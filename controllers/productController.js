// controllers/productController.js

const Product   = require('../models/Product');
const User      = require('../models/User');
const haversine = require('../utils/haversine');
const { cloudinary } = require('../config/cloudinary');

// ── POST /api/products  (gardener only) ───────────────
const createProduct = async (req, res, next) => {
  try {
    const { name, category, price, unit, quantity, description, emoji } = req.body;

    if (!name || !category || !price || !quantity) {
      return res.status(400).json({ success: false, message: 'Name, category, price, quantity are required' });
    }

    const gardener = await User.findById(req.user.id);
    if (!gardener.latitude || !gardener.longitude) {
      return res.status(400).json({
        success: false,
        message: 'Please update your location in profile before listing products',
      });
    }

    let imageData = { url: '', publicId: '' };
    if (req.file) {
      imageData = { url: req.file.path, publicId: req.file.filename };
    }

    const product = await Product.create({
      name,
      category,
      price:        parseFloat(price),
      unit:         unit || 'kg',
      quantity:     parseInt(quantity),
      description,
      emoji:        emoji || '🌿',
      image:        imageData,
      gardenerId:   req.user.id,
      gardenerName: req.user.name,
      latitude:     gardener.latitude,
      longitude:    gardener.longitude,
      address:      gardener.address,
    });

    // Real-time: notify admin dashboard and nearby customers
    const io = req.app.get('io');
    if (io) {
      io.to('admin-room').emit('new-product', {
        id:           product._id,
        name:         product.name,
        gardenerName: product.gardenerName,
        category:     product.category,
        createdAt:    product.createdAt,
      });
      // Broadcast to all connected customers (they filter by distance client-side)
      io.to('customers-room').emit('product-added', {
        id:           product._id,
        name:         product.name,
        emoji:        product.emoji,
        gardenerName: product.gardenerName,
        price:        product.price,
        unit:         product.unit,
        latitude:     product.latitude,
        longitude:    product.longitude,
      });
    }

    res.status(201).json({ success: true, message: 'Product listed successfully!', product });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/products  (all, with optional filters) ───
const getProducts = async (req, res, next) => {
  try {
    const { category, search, sort, lat, lng } = req.query;

    const query = { isAvailable: true, quantity: { $gt: 0 } };
    if (category && category !== 'All') query.category = category;
    if (search) query.$text = { $search: search };

    let products = await Product.find(query).lean();

    // Attach distance if user location provided
    if (lat && lng) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);
      products = products.map((p) => ({
        ...p,
        dist: haversine(userLat, userLng, p.latitude, p.longitude),
      }));
    }

    // Sorting
    if (sort === 'price')    products.sort((a, b) => a.price - b.price);
    else if (sort === 'rating') products.sort((a, b) => b.averageRating - a.averageRating);
    else if (lat && lng)    products.sort((a, b) => (a.dist || 0) - (b.dist || 0));

    res.json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/products/nearby  ─────────────────────────
const getNearbyProducts = async (req, res, next) => {
  try {
    const { lat, lng, radius = 10, category } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'lat and lng query params required' });
    }

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const maxDist = parseFloat(radius);

    const query = { isAvailable: true, quantity: { $gt: 0 } };
    if (category && category !== 'All') query.category = category;

    const all = await Product.find(query).lean();

    const nearby = all
      .map((p) => ({ ...p, dist: haversine(userLat, userLng, p.latitude, p.longitude) }))
      .filter((p) => p.dist <= maxDist)
      .sort((a, b) => a.dist - b.dist);

    res.json({ success: true, count: nearby.length, products: nearby });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/products/:id ─────────────────────────────
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('gardenerId', 'name email phone address avatar bio averageRating');

    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    // Attach distance if user location in query
    let dist = null;
    if (req.query.lat && req.query.lng) {
      dist = haversine(parseFloat(req.query.lat), parseFloat(req.query.lng), product.latitude, product.longitude);
    }

    res.json({ success: true, product: { ...product.toObject(), dist } });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/products/:id  (gardener who owns it) ─────
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    if (product.gardenerId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorised to update this product' });
    }

    const { name, category, price, unit, quantity, description, emoji, isAvailable } = req.body;
    if (name)        product.name        = name;
    if (category)    product.category    = category;
    if (price)       product.price       = parseFloat(price);
    if (unit)        product.unit        = unit;
    if (quantity !== undefined) product.quantity = parseInt(quantity);
    if (description) product.description = description;
    if (emoji)       product.emoji       = emoji;
    if (isAvailable !== undefined) product.isAvailable = isAvailable;

    if (req.file) {
      // Delete old image from Cloudinary
      if (product.image?.publicId) {
        await cloudinary.uploader.destroy(product.image.publicId);
      }
      product.image = { url: req.file.path, publicId: req.file.filename };
    }

    await product.save();
    res.json({ success: true, message: 'Product updated', product });
  } catch (error) {
    next(error);
  }
};

// ── DELETE /api/products/:id  ─────────────────────────
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    if (product.gardenerId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorised to delete this product' });
    }

    if (product.image?.publicId) {
      await cloudinary.uploader.destroy(product.image.publicId);
    }

    await product.deleteOne();
    res.json({ success: true, message: 'Product removed' });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/products/gardener/:id  (all products by a gardener) ──
const getGardenerProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ gardenerId: req.params.id, isAvailable: true }).lean();
    res.json({ success: true, count: products.length, products });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getNearbyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getGardenerProducts,
};

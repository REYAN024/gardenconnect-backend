// routes/productRoutes.js

const express = require('express');
const router  = express.Router();
const {
  createProduct, getProducts, getNearbyProducts,
  getProductById, updateProduct, deleteProduct, getGardenerProducts,
} = require('../controllers/productController');
const { protect, authorise } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

// Public
router.get ('/',                getProducts);
router.get ('/nearby',          getNearbyProducts);
router.get ('/gardener/:id',    getGardenerProducts);
router.get ('/:id',             getProductById);

// Protected
router.post('/',    protect, authorise('gardener'), upload.single('image'), createProduct);
router.put ('/:id', protect, authorise('gardener', 'admin'), upload.single('image'), updateProduct);
router.delete('/:id', protect, authorise('gardener', 'admin'), deleteProduct);

module.exports = router;

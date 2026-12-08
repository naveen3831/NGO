import mongoose from 'mongoose';
import ImageAsset from '../models/ImageAsset.js';
import { uploadImageToCloudinary } from '../utils/cloudinaryService.js';

// @desc    Upload image directly to MongoDB and return database image URL + ID
// @route   POST /api/v1/admin/upload  |  POST /api/v1/auth/upload-image
// @access  Private
export const uploadImage = async (req, res, next) => {
  try {
    const { image, folder = 'general' } = req.body;

    if (!image || typeof image !== 'string' || !image.trim()) {
      return res.status(400).json({ message: 'Please provide an image file or URL to upload.' });
    }

    const safeFolder = String(folder)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '') || 'general';

    const result = await uploadImageToCloudinary(image.trim(), { folder: safeFolder });

    res.status(201).json({
      url: result.url,
      publicId: result.publicId,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Serve an image stored in MongoDB ImageAsset collection
// @route   GET /api/v1/public/images/:id
// @access  Public
export const getStoredImage = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Image not found' });
    }

    const etag = `"img-${id}"`;
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }

    const asset = await ImageAsset.findById(id).select('data contentType');
    if (!asset || !asset.data) {
      return res.status(404).json({ message: 'Image not found' });
    }

    res.set({
      'Content-Type': asset.contentType || 'image/jpeg',
      'Content-Length': asset.data.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: etag,
    });
    res.send(asset.data);
  } catch (error) {
    next(error);
  }
};

// @desc    Serve a keyed image asset stored in MongoDB ImageAsset collection
// @route   GET /api/v1/public/images/asset/:key
// @access  Public
export const getStoredImageByKey = async (req, res, next) => {
  try {
    const key = String(req.params.key || '').trim();
    if (!key) {
      return res.status(404).json({ message: 'Image not found' });
    }

    const etag = `"asset-${key}"`;
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }

    const asset = await ImageAsset.findOne({ key }).select('data contentType');
    if (!asset || !asset.data) {
      return res.status(404).json({ message: 'Image not found' });
    }

    res.set({
      'Content-Type': asset.contentType || 'image/jpeg',
      'Content-Length': asset.data.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: etag,
    });
    res.send(asset.data);
  } catch (error) {
    next(error);
  }
};

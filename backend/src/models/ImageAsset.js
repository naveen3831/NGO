import mongoose from 'mongoose';

const imageAssetSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      trim: true,
    },
    data: {
      type: Buffer,
      required: true,
    },
    contentType: {
      type: String,
      required: true,
      default: 'image/jpeg',
    },
    folder: {
      type: String,
      default: 'general',
    },
    size: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const ImageAsset = mongoose.model('ImageAsset', imageAssetSchema);
export default ImageAsset;

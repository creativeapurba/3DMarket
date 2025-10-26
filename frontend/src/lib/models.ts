import mongoose, { Schema, models } from 'mongoose';

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  createdAt: { type: Date, default: Date.now },
});

const Model3DSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  previewImageUrl: { type: String, required: true },
  objFileId: { type: String },
  fbxFileId: { type: String },
  objDownloadUrl: { type: String },
  fbxDownloadUrl: { type: String },
  category: { type: String, required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

const OrderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  modelIds: [{ type: Schema.Types.ObjectId, ref: 'Model3D' }],
  totalAmount: { type: Number, required: true },
  status: { type: String, default: 'completed' },
  createdAt: { type: Date, default: Date.now },
});

export const User = models.User || mongoose.model('User', UserSchema);
export const Model3D = models.Model3D || mongoose.model('Model3D', Model3DSchema);
export const Order = models.Order || mongoose.model('Order', OrderSchema);
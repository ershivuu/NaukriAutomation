import mongoose from 'mongoose';
import CryptoJS from 'crypto-js';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // 🔒 Encrypted password
    resumePath: { type: String, default: null }, // 📄 Store resume path on server
    headlines: [{ type: String }], // 🧠 Store multiple headlines
  },
  { timestamps: true },
);

// ✅ Encrypt password before saving
userSchema.pre('save', function (next) {
  if (!this.isModified('password')) return next();

  this.password = CryptoJS.AES.encrypt(
    this.password,
    process.env.SECRET_KEY,
  ).toString();

  next();
});

// ✅ Method to decrypt password
userSchema.methods.getDecryptedPassword = function () {
  const bytes = CryptoJS.AES.decrypt(this.password, process.env.SECRET_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};

const User = mongoose.model('User', userSchema);
export default User;

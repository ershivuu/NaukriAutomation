import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import CryptoJS from "crypto-js"
import { verifyNaukriCredentials } from '../utils/naukriVerify.js';

export const registerUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Verify credentials on Naukri
    const isValid = await verifyNaukriCredentials(email, password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid Naukri credentials' });
    }

    // Create new user
    const user = new User({ email, password });
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.status(201).json({
      message: 'Registration successful',
      user: { id: user._id, email: user.email },
      token,
    });
  } catch (error) {
    console.error('Register Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1️⃣ Validate input
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    // 2️⃣ Find user in DB
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // 3️⃣ Decrypt stored password
    const decryptedPassword = CryptoJS.AES.decrypt(
      user.password,
      process.env.SECRET_KEY,
    ).toString(CryptoJS.enc.Utf8);

    // 4️⃣ Compare passwords
    if (password !== decryptedPassword) {
      return res.status(401).json({ message: 'Invalid password' });
    }

    // 5️⃣ Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    // 6️⃣ Send success response
    res.status(200).json({
      message: 'Login successful',
      user: { id: user._id, email: user.email },
      token,
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

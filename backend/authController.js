const bcrypt = require("bcrypt");
const { User, Role } = require("../models");
const { generateToken } = require("../utils/jwt");
const { User, Role } = require("./models");
const { generateToken } = require("./utils/jwt");

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Find user by email and include their role
    const user = await User.findOne({
      where: { email },
      include: {
        model: Role,
        attributes: ["name"]
      }
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Compare submitted password with the hashed password in the database
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Generate token
    const token = generateToken(user);

    res.json({ message: "Login successful", token, user: { id: user.id, email: user.email, role: user.Role.name } });
  } catch (error) {
    next(error); // Pass error to the global error handler
  }
};

module.exports = { login };
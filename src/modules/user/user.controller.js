import { UserService } from "./user.service.js";
import { validateCreateUser, validateUpdateUser } from "./user.validation.js";
import jwt from "jsonwebtoken";

export class UserController {
  static async getById(req, res) {
    try {
      const { id } = req.params;

      const user = await UserService.getById(id);

      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  }

  static async getByUsername(req, res) {
    try {
      const { username } = req.params;

      const formattedUsername = username.startsWith("@")
        ? username
        : `@${username}`;

      const user = await UserService.getByUsername(formattedUsername);

      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  }

  static async create(req, res) {
    const { name, username, email, password } = req.body;
    const formattedUsername = `@${username}`;

    try {
      const validation = validateCreateUser({
        name,
        username: formattedUsername,
        email,
        password,
      });

      if (!validation.success) {
        return res
          .status(400)
          .json({ message: JSON.parse(validation.error.message) });
      }

      const user = await UserService.create({
        name,
        username: formattedUsername,
        email,
        password,
      });

      res.status(201).json({ message: "Usuario registrado", user: user });
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }
  }

  static async login(req, res) {
    try {
      const { input, password } = req.body;

      const user = await UserService.login({ input, password });

      const token = jwt.sign(
        {
          id: user._id,
          username: user.username,
          name: user.name,
          avatar: user.avatar,
        },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      res
        .status(200)
        .cookie("jwt", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "prod",
          sameSite: process.env.NODE_ENV === "prod" ? "None" : "Lax",
        })
        .json({ message: "Login correcto", user: user });
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }
  }

  static async logout(req, res) {
    res.status(200).clearCookie("jwt").json({ message: "Se cerró la sesión" });
  }

  static async update(req, res) {
    // No actualiza password ni username
    const { id } = req.params;
    const input = req.body;

    try {
      const validation = validateUpdateUser(input);

      if (!validation.success) {
        return res
          .status(400)
          .json({ message: JSON.parse(validation.error.message) });
      }

      const updatedUser = await UserService.update(id, validation.data);

      res
        .status(200)
        .json({ message: "Usuario actualizado", user: updatedUser });
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }
  }

  static async me(req, res) {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "No autorizado" });
      }

      return res.json({
        user: {
          id: req.user.id,
          username: req.user.username,
          name: req.user.name,
          avatar: req.user.avatar,
        },
      });
    } catch {
      return res.status(500).json({ message: "Error interno en el servidor" });
    }
  }
}

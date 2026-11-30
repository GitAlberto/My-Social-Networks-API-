/**
 * Routes User
 *
 * Fait le lien entre une URL + une méthode HTTP et la fonction du contrôleur à appeler.
 * Ce fichier ne contient aucune logique : il ne fait qu'aiguiller.
 *
 * Toutes ces routes sont montées sur "/users" dans app.js,
 * donc "/" ici correspond à "/users" et "/:id" à "/users/:id".
 */

const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");

// /users
router.post("/", userController.createUser); // créer un user
router.get("/", userController.getUsers); // lister / rechercher (?search=...)

// /users/:id   (":id" est une variable, récupérée dans req.params.id)
router.get("/:id", userController.getUserById); // lire un user
router.put("/:id", userController.updateUser); // modifier un user
router.delete("/:id", userController.deleteUser); // supprimer un user

module.exports = router;
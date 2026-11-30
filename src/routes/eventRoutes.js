/**
 * Routes Event
 * Montées sur "/events" dans app.js.
 */

const express = require("express");
const router = express.Router();
const eventController = require("../controllers/eventController");

// /events
router.post("/", eventController.createEvent); // créer (+ inscrire l'organisateur)
router.get("/", eventController.getEvents); // lister / rechercher (?search=, ?visibility=)

// /events/:id
router.get("/:id", eventController.getEventById); // lire (avec organisateurs et participants)
router.put("/:id", eventController.updateEvent); // modifier
router.delete("/:id", eventController.deleteEvent); // supprimer (+ ses inscriptions)

module.exports = router;
/**
 * Contrôleur Event
 *
 * CRUDS des événements.
 * La gestion des participants (ajout, retrait, changement de rôle) sera dans
 * un contrôleur à part : eventMemberController.js
 */

const Event = require("../models/Event");
const EventMember = require("../models/EventMember");
const User = require("../models/User");
const handleError = require("../utils/handleError");

/**
 * POST /events
 * Crée un événement ET inscrit son créateur comme organisateur.
 *
 * Body attendu : {
 *   organizerId,                         ← ID du user qui crée l'événement (obligatoire)
 *   name, startDate, endDate, location,  ← obligatoires
 *   description, coverPhotoUrl, visibility, group,
 *   shoppingListEnabled, carpoolEnabled, ticketingEnabled
 * }
 * Réponses : 201 (créé), 400 (données invalides), 404 (organisateur introuvable)
 *
 * Règle du cahier des charges : un événement est géré par 1 ou plusieurs organisateurs.
 * On le garantit en créant l'organisateur dans la foulée de l'événement.
 */
exports.createEvent = async (req, res) => {
    try {
        // On sépare organizerId du reste : ce n'est pas un champ de l'Event
        const { organizerId, ...eventData } = req.body;

        if (!organizerId) {
            return res.status(400).json({ error: "organizerId est obligatoire" });
        }

        // On vérifie que l'organisateur existe AVANT de créer quoi que ce soit
        const organizer = await User.findById(organizerId);
        if (!organizer) {
            return res.status(404).json({ error: "Organisateur introuvable" });
        }

        const event = await Event.create(eventData);

        try {
            await EventMember.create({ event: event._id, user: organizerId, role: "organizer" });
        } catch (err) {
            // COMPENSATION : l'organisateur n'a pas pu être inscrit.
            // On supprime l'événement pour ne pas laisser un événement sans organisateur.
            await Event.findByIdAndDelete(event._id);
            throw err; // l'erreur continue vers le catch principal, qui répond au client
        }

        res.status(201).json(event);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * GET /events
 * GET /events?search=concert&visibility=public
 * Liste les événements, avec filtres facultatifs :
 *   - search     : cherche dans le nom et le lieu
 *   - visibility : public ou private
 * Réponse : 200 + tableau d'événements, triés du plus proche au plus lointain
 */
exports.getEvents = async (req, res) => {
    try {
        const filter = {};

        if (req.query.search) {
            const regex = new RegExp(req.query.search, "i"); // "i" = insensible à la casse
            filter.$or = [{ name: regex }, { location: regex }];
        }
        if (req.query.visibility) {
            filter.visibility = req.query.visibility;
        }

        const events = await Event.find(filter).sort({ startDate: 1 }); // 1 = ordre croissant
        res.json(events);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * GET /events/:id
 * Récupère un événement avec ses organisateurs et participants.
 * Réponses : 200, 400 (ID mal formé), 404 (introuvable)
 */
exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: "Événement introuvable" });

        // populate remplace l'ID du user par ses infos (prénom, nom, pseudo uniquement)
        const members = await EventMember.find({ event: event._id })
            .populate("user", "firstName lastName username");

        // On renvoie l'événement + ses membres séparés par rôle
        res.json({
            ...event.toJSON(),
            organizers: members.filter((m) => m.role === "organizer").map((m) => m.user),
            participants: members.filter((m) => m.role === "participant").map((m) => m.user)
        });
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * PUT /events/:id
 * Modifie un événement. On peut n'envoyer que les champs à changer.
 * Réponses : 200, 400 (données invalides), 404 (introuvable)
 *
 * findById + save() plutôt que findByIdAndUpdate() : save() relance le
 * pre("validate") du modèle (date de fin après début, billetterie si public).
 */
exports.updateEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.status(404).json({ error: "Événement introuvable" });

        Object.assign(event, req.body);
        await event.save();
        res.json(event);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * DELETE /events/:id
 * Supprime un événement ET toutes ses inscriptions.
 * Réponses : 204, 400 (ID mal formé), 404 (introuvable)
 */
exports.deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ error: "Événement introuvable" });

        // Mongo ne supprime pas en cascade : sans ça, des EventMember pointeraient
        // vers un événement qui n'existe plus
        await EventMember.deleteMany({ event: event._id });

        res.status(204).send();
    } catch (err) {
        handleError(res, err);
    }
};
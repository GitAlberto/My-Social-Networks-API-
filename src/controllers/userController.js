/**
 * Contrôleur User
 *
 * Contient la logique des 5 opérations CRUDS sur les utilisateurs :
 * Create, Read (un ou plusieurs), Update, Delete, Search.
 *
 * Chaque fonction reçoit :
 *   - req : la requête du client (req.body = données envoyées, req.params = l'ID dans l'URL,
 *           req.query = les paramètres après le "?" dans l'URL)
 *   - res : l'objet qui sert à répondre (code HTTP + JSON)
 *
 * Les URLs qui appellent ces fonctions sont définies dans routes/userRoutes.js.
 */

const User = require("../models/User");

/**
 * Traduit les erreurs de Mongo / Mongoose en réponses HTTP compréhensibles.
 * Utilisée dans le catch de toutes les fonctions, pour ne pas répéter ce code partout.
 */
const handleError = (res, err) => {
    // 11000 = code Mongo quand un index unique est violé (ex : email déjà pris)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0]; // le champ en doublon : "email" ou "username"
        return res.status(409).json({ error: `Ce ${field} est déjà utilisé` });
    }

    // Une règle du schéma n'est pas respectée (champ obligatoire manquant, email mal formé...)
    if (err.name === "ValidationError") {
        return res.status(400).json({ error: err.message });
    }

    // L'ID dans l'URL n'a pas le format d'un ObjectId Mongo (ex : /users/abc)
    if (err.name === "CastError") {
        return res.status(400).json({ error: "ID invalide" });
    }

    // Erreur imprévue : on la log côté serveur, mais on ne donne aucun détail
    // technique au client (ça pourrait aider un attaquant)
    console.error(err);
    return res.status(500).json({ error: "Erreur serveur" });
};

/**
 * POST /users
 * Crée un utilisateur.
 * Body attendu : { firstName, lastName, username, email, password, birthDate?, avatarUrl? }
 * Réponses : 201 (créé), 400 (données invalides), 409 (email ou username déjà pris)
 */
exports.createUser = async (req, res) => {
    try {
        // Le hachage du mot de passe se fait tout seul dans le hook pre("save") du modèle
        const user = await User.create(req.body);
        res.status(201).json(user);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * GET /users
 * GET /users?search=thomas
 * Liste les utilisateurs. Avec ?search=, filtre sur le prénom, le nom ou le pseudo.
 * Réponse : 200 + tableau d'utilisateurs (vide si aucun résultat)
 */
exports.getUsers = async (req, res) => {
    try {
        const filter = {}; // filtre vide = tous les users

        if (req.query.search) {
            // "i" = insensible à la casse : "thomas" trouve aussi "Thomas"
            const regex = new RegExp(req.query.search, "i");

            // $or = au moins une des conditions doit être vraie
            filter.$or = [{ firstName: regex }, { lastName: regex }, { username: regex }];
        }

        const users = await User.find(filter);
        res.json(users);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * GET /users/:id
 * Récupère un utilisateur par son ID.
 * Réponses : 200 (trouvé), 400 (ID mal formé), 404 (aucun user avec cet ID)
 */
exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });
        res.json(user);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * PUT /users/:id
 * Modifie un utilisateur. On peut n'envoyer que les champs à changer.
 * Réponses : 200 (modifié), 400 (données invalides), 404 (introuvable), 409 (email/username pris)
 *
 * IMPORTANT : on fait findById + save() au lieu de findByIdAndUpdate().
 * findByIdAndUpdate() ne déclenche pas le hook pre("save") : si le user change
 * son mot de passe, il serait enregistré EN CLAIR dans la base.
 * save() déclenche le hook, et relance aussi toutes les validations du schéma.
 */
exports.updateUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

        // Copie les champs envoyés par le client sur le user existant
        Object.assign(user, req.body);

        await user.save();
        res.json(user);
    } catch (err) {
        handleError(res, err);
    }
};

/**
 * DELETE /users/:id
 * Supprime un utilisateur.
 * Réponses : 204 (supprimé, pas de contenu renvoyé), 400 (ID mal formé), 404 (introuvable)
 */
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });
        res.status(204).send();
    } catch (err) {
        handleError(res, err);
    }
};
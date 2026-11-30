/**
 * Traduit les erreurs de Mongo / Mongoose en réponses HTTP compréhensibles.
 * Partagée par tous les contrôleurs : à utiliser dans chaque catch.
 *
 * Usage : catch (err) { handleError(res, err); }
 */
const handleError = (res, err) => {
    // 11000 = code Mongo quand un index unique est violé (ex : email déjà pris)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue).join(", "); // le ou les champs en doublon
        return res.status(409).json({ error: `Doublon sur : ${field}` });
    }

    // Une règle du schéma n'est pas respectée (champ obligatoire manquant, enum invalide...)
    if (err.name === "ValidationError") {
        return res.status(400).json({ error: err.message });
    }

    // Un ID n'a pas le format d'un ObjectId Mongo (ex : /events/abc)
    if (err.name === "CastError") {
        return res.status(400).json({ error: `Valeur invalide pour ${err.path}` });
    }

    // Erreur imprévue : on la log côté serveur, sans détail technique pour le client
    console.error(err);
    return res.status(500).json({ error: "Erreur serveur" });
};

module.exports = handleError;
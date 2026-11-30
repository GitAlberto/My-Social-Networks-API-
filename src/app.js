/**
 * Point d'entrée de l'API
 *
 * 1. Charge les variables du fichier .env
 * 2. Configure le serveur Express
 * 3. Branche les routes de chaque ressource
 * 4. Se connecte à MongoDB, puis démarre le serveur
 */

require("dotenv").config(); // doit rester en premier : les autres fichiers lisent process.env
const express = require("express");
const mongoose = require("mongoose");

const userRoutes = require("./routes/userRoutes");
const eventRoutes = require("./routes/eventRoutes");

const app = express();

// Permet de lire le JSON envoyé dans le body des requêtes (req.body)
app.use(express.json());

// Route de test : vérifie que l'API répond
app.get("/", (req, res) => {
    res.json({ message: "API My Social Networks en ligne" });
});

// Branchement des ressources : chaque fichier de routes est monté sur son préfixe
app.use("/users", userRoutes);
app.use("/events", eventRoutes);

// Aucune route ne correspond : on renvoie un 404 en JSON (et pas la page HTML par défaut d'Express)
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} introuvable` });
});

// On démarre le serveur seulement une fois connecté à Mongo :
// inutile d'accepter des requêtes si la base n'est pas joignable
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ Connecté à MongoDB");
        app.listen(process.env.PORT, () => {
            console.log(`🚀 Serveur sur http://localhost:${process.env.PORT}`);
        });
    })
    .catch((err) => console.error("❌ Erreur MongoDB :", err.message));
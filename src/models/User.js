/**
 * Modèle User
 *
 * Définit la forme d'un utilisateur dans MongoDB : quels champs existent,
 * lesquels sont obligatoires, et les règles que Mongo doit faire respecter.
 * Mongoose crée automatiquement la collection "users" à partir de ce modèle.
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        firstName: { type: String, required: true, trim: true },
        lastName: { type: String, required: true, trim: true },

        // Pseudo affiché publiquement, unique dans toute l'appli
        username: { type: String, required: true, unique: true, trim: true },

        email: {
            type: String,
            required: true,

            // Règle du cahier des charges : deux utilisateurs ne peuvent pas avoir le même email.
            // "unique" crée un index dans Mongo, qui refuse les doublons (erreur 11000).
            unique: true,

            // On nettoie l'email AVANT de l'enregistrer, sinon "Thomas@Gmail.com" et
            // "thomas@gmail.com " seraient vus comme deux emails différents.
            lowercase: true, // tout en minuscules
            trim: true, // retire les espaces au début et à la fin

            // Vérification simple du format (quelque chose@quelque chose.quelque chose)
            match: [/^\S+@\S+\.\S+$/, "Email invalide"]
        },

        password: {
            type: String,
            required: true,
            minlength: 8,

            // Le mot de passe n'est jamais renvoyé par les lectures (find, findById...).
            // Il faut le demander explicitement avec .select("+password"), par exemple au login.
            select: false
        },

        // On stocke la date de naissance et pas l'âge : un âge stocké devient faux chaque année
        birthDate: { type: Date },

        // URL de la photo de profil (on ne stocke pas l'image elle-même dans Mongo)
        avatarUrl: { type: String }
    },
    {
        // Ajoute automatiquement createdAt et updatedAt sur chaque document
        timestamps: true
    }
);

/**
 * Hook "pre save" : code lancé automatiquement par Mongoose juste avant chaque save().
 * Il hache le mot de passe pour qu'il ne soit jamais stocké en clair.
 *
 * ATTENTION : ce hook se déclenche sur create() et save(), mais PAS sur
 * findByIdAndUpdate() ni updateOne(). Pour modifier un user, passer par save()
 * (voir updateUser dans le contrôleur), sinon le mot de passe serait stocké en clair.
 */
userSchema.pre("save", async function () {
    // Si le mot de passe n'a pas changé (ex : le user modifie juste son prénom),
    // on ne fait rien. Sinon on hacherait le hash existant, et le user
    // ne pourrait plus jamais se connecter.
    if (!this.isModified("password")) return;

    // 10 = coût du hachage. Plus c'est haut, plus c'est lent à casser. 10 est le standard.
    this.password = await bcrypt.hash(this.password, 10);
});

/**
 * Transformation appliquée chaque fois qu'un user est converti en JSON,
 * c'est-à-dire juste avant de partir dans une réponse HTTP.
 *
 * Pourquoi en plus de "select: false" ? Parce que select: false n'agit qu'à la LECTURE
 * dans la base. Après un create(), Mongoose renvoie l'objet qu'il vient de fabriquer,
 * hash compris, sans relire la base. Ce toJSON est le second garde, à la sortie.
 */
userSchema.set("toJSON", {
    transform: (doc, ret) => {
        delete ret.password; // ne jamais exposer le hash du mot de passe
        delete ret.__v; // champ interne de Mongoose (numéro de version), inutile pour le client
        return ret;
    }
});

module.exports = mongoose.model("User", userSchema);
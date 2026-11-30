/**
 * Modèle Event
 *
 * Un événement créé par un ou plusieurs organisateurs.
 * Les organisateurs et participants ne sont PAS stockés ici : ils vivent dans
 * la collection "eventmembers" (voir EventMember.js), parce qu'un événement
 * public peut avoir des dizaines de milliers de participants.
 */

const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, trim: true },

        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },

        location: { type: String, required: true, trim: true },

        // URL de l'image de couverture (l'image elle-même n'est pas stockée dans Mongo)
        coverPhotoUrl: { type: String },

        // public : visible par tous / private : accessible uniquement aux invités
        visibility: {
            type: String,
            enum: ["public", "private"],
            default: "public"
        },

        // Facultatif : l'événement a été créé dans un groupe (cahier des charges, partie 1.2)
        group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", default: null },

        // Options activables par les organisateurs.
        // Les routes de shopping list, covoiturage et billetterie vérifient ces booléens
        // avant d'accepter quoi que ce soit.
        shoppingListEnabled: { type: Boolean, default: false },
        carpoolEnabled: { type: Boolean, default: false },
        ticketingEnabled: { type: Boolean, default: false }
    },
    { timestamps: true }
);

/**
 * Règles qui portent sur plusieurs champs à la fois.
 * Un simple "required" ne peut pas les exprimer, donc on les vérifie avant chaque validation.
 */
eventSchema.pre("validate", function () {
    // Un événement ne peut pas se terminer avant d'avoir commencé
    if (this.startDate && this.endDate && this.endDate <= this.startDate) {
        this.invalidate("endDate", "La date de fin doit être après la date de début");
    }

    // Cahier des charges : seuls certains événements PUBLICS ont une billetterie
    if (this.ticketingEnabled && this.visibility !== "public") {
        this.invalidate("ticketingEnabled", "La billetterie n'est possible que sur un événement public");
    }
});

eventSchema.set("toJSON", {
    transform: (doc, ret) => {
        delete ret.__v;
        return ret;
    }
});

module.exports = mongoose.model("Event", eventSchema);
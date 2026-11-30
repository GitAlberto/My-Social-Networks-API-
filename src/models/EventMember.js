/**
 * Modèle EventMember
 *
 * Collection de liaison entre un User et un Event, avec son rôle.
 * Un document = "tel user participe à tel événement, avec tel rôle".
 *
 * Équivalent d'une table d'association en SQL.
 * Permet de répondre facilement aux deux questions :
 *   - qui participe à cet événement ?        → EventMember.find({ event: eventId })
 *   - à quels événements participe ce user ? → EventMember.find({ user: userId })
 */

const mongoose = require("mongoose");

const eventMemberSchema = new mongoose.Schema(
    {
        event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

        // organizer : gère l'événement / participant : y assiste
        role: {
            type: String,
            enum: ["organizer", "participant"],
            default: "participant"
        }
    },
    { timestamps: true }
);

// Un user ne peut être inscrit qu'une seule fois au même événement.
// Index composé : c'est le COUPLE (event, user) qui doit être unique.
eventMemberSchema.index({ event: 1, user: 1 }, { unique: true });

eventMemberSchema.set("toJSON", {
    transform: (doc, ret) => {
        delete ret.__v;
        return ret;
    }
});

module.exports = mongoose.model("EventMember", eventMemberSchema);
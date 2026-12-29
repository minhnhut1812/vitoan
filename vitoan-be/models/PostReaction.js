const mongoose = require("mongoose");

const REACTION_TYPES = ["like", "love", "fire", "clap", "wow"];

const postReactionSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: REACTION_TYPES, required: true },
  },
  { timestamps: true }
);

postReactionSchema.index({ post: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("PostReaction", postReactionSchema);
module.exports.REACTION_TYPES = REACTION_TYPES;

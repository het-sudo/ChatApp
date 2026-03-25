import mongoose, { Document, Schema } from 'mongoose';

// Interface describing a Room document
export interface IRoom extends Document {
  name: string;
  description: string;
  createdBy: mongoose.Types.ObjectId;
}

const RoomSchema = new Schema<IRoom>(
  {
    name:        { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    createdBy:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IRoom>('Room', RoomSchema);

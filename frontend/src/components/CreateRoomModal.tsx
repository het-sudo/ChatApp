import React, { useState } from 'react';
import api from '../api/axios';
import { Room } from '../types';

interface Props {
  onClose: () => void;
  onCreated: (room: Room) => void;
}

const CreateRoomModal: React.FC<Props> = ({ onClose, onCreated }) => {
  const [name, setName]               = useState('');
  const [description, setDescription] = useState('');
  const [error, setError]             = useState('');
  const [loading, setLoading]         = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/rooms', { name: name.trim(), description });
      onCreated(res.data); // Pass the new room back to ChatPage
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Stop clicks inside modal from closing it */}
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Create a Room</h3>

        {error && <div className="error-message">⚠️ {error}</div>}

        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label" htmlFor="room-name">Room Name</label>
            <input
              id="room-name"
              className="form-input"
              type="text"
              placeholder="e.g. general, design, random"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="room-desc">Description (optional)</label>
            <input
              id="room-desc"
              className="form-input"
              type="text"
              placeholder="What's this room about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button
              id="btn-cancel-modal"
              type="button"
              className="btn-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              id="btn-create-confirm"
              type="submit"
              className="btn-modal-primary"
              disabled={loading || !name.trim()}
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRoomModal;

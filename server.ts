import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';

async function startServer() {
  const app = express();
  const server = createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
    },
  });
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  // Socket.io Signaling Server
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-room', (roomId) => {
      socket.join(roomId);
      console.log(`User ${socket.id} joined room ${roomId}`);
      // Tell others in the room that someone joined
      socket.to(roomId).emit('user-joined', socket.id);
      
      // Send the current list of socket IDs to the person who just joined
      // Wait for a small tick so they are fully joined
      setTimeout(async () => {
        const sockets = await io.in(roomId).fetchSockets();
        const users = sockets.map((s) => s.id).filter((id) => id !== socket.id);
        socket.emit('room-users', users);
      }, 100);
    });

    socket.on('signal', (data) => {
      // Relay WebRTC signaling data
      io.to(data.to).emit('signal', {
        from: socket.id,
        signal: data.signal,
      });
    });

    socket.on('talking', (data) => {
      // Broadcast that this user is talking (for UI updates)
      socket.to(data.roomId).emit('user-talking', {
        userId: socket.id,
        isTalking: data.isTalking,
      });
    });

    socket.on('disconnecting', () => {
      socket.rooms.forEach((roomId) => {
        if (roomId !== socket.id) {
          socket.to(roomId).emit('user-left', socket.id);
        }
      });
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

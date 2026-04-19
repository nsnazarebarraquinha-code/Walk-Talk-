import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ],
};

export function useWalkieTalkie(roomId: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [peers, setPeers] = useState<string[]>([]);
  const [activeTalkers, setActiveTalkers] = useState<Set<string>>(new Set());
  const [isTalking, setIsTalking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  // Init socket and media
  useEffect(() => {
    let currentSocket: Socket;

    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, 
            video: false 
        });
        
        // Start muted by default! (Walkie talkie style)
        stream.getAudioTracks().forEach(track => track.enabled = false);
        localStreamRef.current = stream;

        // Connect socket only after we have media
        // Connect to current host
        const wssUrl = window.location.protocol === 'https:' ? `wss://${window.location.host}` : `ws://${window.location.host}`;
        currentSocket = io();
        setSocket(currentSocket);

        currentSocket.on('connect', () => {
          console.log('Connected to signaling server');
          currentSocket.emit('join-room', roomId);
        });

        currentSocket.on('room-users', (users: string[]) => {
          console.log('Users in room:', users);
          setPeers(users);
          // We joined, create connections as initiator to existing users
          users.forEach(userId => createPeerConnection(userId, true, currentSocket, stream));
        });

        currentSocket.on('user-joined', (userId: string) => {
          console.log('User joined:', userId);
          setPeers(prev => [...prev, userId]);
          // We wait for them to send the offer
          createPeerConnection(userId, false, currentSocket, stream);
        });

        currentSocket.on('signal', async (data: { from: string, signal: any }) => {
          const pc = peerConnectionsRef.current.get(data.from);
          if (!pc) return;

          try {
            if (data.signal.type === 'offer') {
              await pc.setRemoteDescription(new RTCSessionDescription(data.signal));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              currentSocket.emit('signal', { to: data.from, signal: answer });
            } else if (data.signal.type === 'answer') {
              await pc.setRemoteDescription(new RTCSessionDescription(data.signal));
            } else if (data.signal.candidate) {
              await pc.addIceCandidate(new RTCIceCandidate(data.signal.candidate));
            }
          } catch (err) {
            console.error('Error handling signal', err);
          }
        });

        currentSocket.on('user-talking', (data: { userId: string, isTalking: boolean }) => {
            setActiveTalkers(prev => {
                const next = new Set(prev);
                if (data.isTalking) next.add(data.userId);
                else next.delete(data.userId);
                return next;
            });
        });

        currentSocket.on('user-left', (userId: string) => {
          console.log('User left:', userId);
          setPeers(prev => prev.filter(id => id !== userId));
          setActiveTalkers(prev => {
              const next = new Set(prev);
              next.delete(userId);
              return next;
          });
          const pc = peerConnectionsRef.current.get(userId);
          if (pc) {
            pc.close();
            peerConnectionsRef.current.delete(userId);
          }
          const audioEl = audioElementsRef.current.get(userId);
          if (audioEl) {
            audioEl.remove();
            audioElementsRef.current.delete(userId);
          }
        });

      } catch (err) {
        console.error('Error accessing media devices.', err);
        setError("Erro ao acessar o microfone. Verifique as permissões.");
      }
    };

    const createPeerConnection = (userId: string, isInitiator: boolean, sck: Socket, stream: MediaStream) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnectionsRef.current.set(userId, pc);

      // Add local tracks
      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sck.emit('signal', { to: userId, signal: { candidate: event.candidate } });
        }
      };

      pc.ontrack = (event) => {
        // Create audio element for this remote stream
        let audioEl = audioElementsRef.current.get(userId);
        if (!audioEl) {
            audioEl = document.createElement('audio');
            audioEl.autoplay = true;
            document.body.appendChild(audioEl);
            audioElementsRef.current.set(userId, audioEl);
        }
        audioEl.srcObject = event.streams[0];
      };

      if (isInitiator) {
        pc.createOffer().then(offer => {
            return pc.setLocalDescription(offer);
        }).then(() => {
            sck.emit('signal', { to: userId, signal: pc.localDescription });
        }).catch(err => console.error(err));
      }
    };

    initMedia();

    return () => {
      if (currentSocket) currentSocket.disconnect();
      peerConnectionsRef.current.forEach(pc => pc.close());
      audioElementsRef.current.forEach(audio => audio.remove());
      if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [roomId]);

  const startTalking = () => {
    if (localStreamRef.current && socket) {
      localStreamRef.current.getAudioTracks().forEach(track => track.enabled = true);
      setIsTalking(true);
      socket.emit('talking', { roomId, isTalking: true });
    }
  };

  const stopTalking = () => {
    if (localStreamRef.current && socket) {
      localStreamRef.current.getAudioTracks().forEach(track => track.enabled = false);
      setIsTalking(false);
      socket.emit('talking', { roomId, isTalking: false });
    }
  };

  return { peers, activeTalkers, isTalking, startTalking, stopTalking, error };
}

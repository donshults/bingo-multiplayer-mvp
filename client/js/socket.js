// Socket.io connection
const socket = io(window.location.origin);

// Connection error handling
socket.on('connect_error', (error) => {
    console.error('Connection error:', error);
});

socket.on('disconnect', (reason) => {
    console.log('Disconnected:', reason);
    
    // Try to reconnect after a delay
    if (reason === 'io server disconnect') {
        setTimeout(() => {
            socket.connect();
        }, 1000);
    }
});
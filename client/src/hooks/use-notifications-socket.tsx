import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./use-auth";
import { useToast } from "./use-toast";
import { queryClient } from "@/lib/queryClient";

export function useNotificationsSocket() {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const { user } = useAuth();
  const { toast } = useToast();

  // Effect to establish socket connection with reconnect and heartbeat
  useEffect(() => {
    if (!user) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

      let ws: WebSocket;
      let heartbeatInterval: NodeJS.Timeout;
      let reconnectTimeout: NodeJS.Timeout;

      const connect = () => {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket connected');
          setConnected(true);

          // Send authentication message once connected
          ws.send(JSON.stringify({
            type: 'authenticate',
            userId: user.id
          }));

          // Start heartbeat ping every 30 seconds
          heartbeatInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 30000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            if (data.type === 'pong') {
              // Received pong, connection is alive
              // Could reset a timeout here if implementing timeout detection
            } else if (data.type === 'notification_count') {
              setNotificationCount(data.count);
            } else if (data.type === 'new_notification') {
              queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
              setNotificationCount(prev => prev + 1);
              toast({
                title: "New Notification",
                description: data.notification.message,
                duration: 5000,
              });
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected');
          setConnected(false);
          clearInterval(heartbeatInterval);
          // Attempt reconnect after 5 seconds
          reconnectTimeout = setTimeout(() => {
            connect();
          }, 5000);
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setConnected(false);
          ws.close();
        };

        setSocket(ws);
      };

      connect();

      return () => {
        clearInterval(heartbeatInterval);
        clearTimeout(reconnectTimeout);
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    }, [user]);
    
    // Handle incoming messages
    useEffect(() => {
      if (!socket) return;
      
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'notification_count') {
            setNotificationCount(data.count);
          }
          else if (data.type === 'new_notification') {
            // Invalidate notifications query to refresh the list
            queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
            
            // Update the count
            setNotificationCount(prev => prev + 1);
            
            // Show a toast notification
            toast({
              title: "New Notification",
              description: data.notification.message,
              duration: 5000,
            });
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
    }, [socket, toast]);
    
    // Method to send a message through the socket
    const sendMessage = useCallback((message: any) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
      } else {
        console.error('WebSocket is not connected');
      }
    }, [socket]);
    
    return {
      socket,
      connected,
      notificationCount,
      sendMessage,
    };
  }

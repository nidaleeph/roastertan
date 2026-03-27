"use client";

import { useEffect, useRef } from "react";
import PusherClient from "pusher-js";

let pusherClient: PusherClient | null = null;

function getPusherClient(): PusherClient {
  if (!pusherClient) {
    pusherClient = new PusherClient(
      process.env.NEXT_PUBLIC_PUSHER_KEY!,
      {
        cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      },
    );
  }
  return pusherClient;
}

export function usePusherChannel(
  channelName: string,
  eventName: string,
  callback: (data: any) => void,
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const client = getPusherClient();
    const channel = client.subscribe(channelName);

    channel.bind(eventName, (data: any) => {
      callbackRef.current(data);
    });

    return () => {
      channel.unbind(eventName);
      client.unsubscribe(channelName);
    };
  }, [channelName, eventName]);
}

import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import type * as StompTypes from 'stompjs';
// @ts-ignore
import { Stomp } from 'stompjs/lib/stomp.js';
import SockJS from 'sockjs-client';

@Injectable({
  providedIn: 'root'
})
export class WebSocketService implements OnDestroy {
  private stompClient: StompTypes.Client | null = null;
  private isConnectedSubject = new BehaviorSubject<boolean>(false);
  public isConnected$ = this.isConnectedSubject.asObservable();
  private subscriptions: Map<string, StompTypes.Subscription> = new Map();
  private topicHandlers: Map<string, (data: any) => void> = new Map();
  private isConnecting = false;
  private shouldReconnect = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private authService: AuthService) {}

  connect(): void {
    this.shouldReconnect = true;
    if (this.isConnecting || (this.stompClient && this.isConnectedSubject.value)) {
      return;
    }

    this.clearReconnectTimer();
    this.isConnecting = true;

    const socket = new SockJS(environment.wsUrl);
    const client: StompTypes.Client = Stomp.over(socket);
    client.debug = () => {};
    this.stompClient = client;

    const headers: { [key: string]: string } = {};
    const token = this.authService.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    client.connect(
      headers,
      () => {
        this.isConnecting = false;
        this.isConnectedSubject.next(true);
        this.resubscribeAll();
      },
      () => {
        this.isConnecting = false;
        this.isConnectedSubject.next(false);
        this.subscriptions.clear();
        if (this.shouldReconnect) {
          this.scheduleReconnect();
        }
      }
    );
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (this.shouldReconnect && !this.isConnectedSubject.value) {
        this.connect();
      }
    }, 3000);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private resubscribeAll(): void {
    if (!this.stompClient || !this.isConnectedSubject.value) return;
    this.subscriptions.forEach(sub => {
      try {
        sub.unsubscribe();
      } catch {}
    });
    this.subscriptions.clear();

    this.topicHandlers.forEach((callback, topic) => {
      this.attachSubscription(topic, callback);
    });
  }

  private attachSubscription(topic: string, callback: (data: any) => void): StompTypes.Subscription | null {
    if (!this.stompClient || !this.isConnectedSubject.value) {
      return null;
    }
    if (this.subscriptions.has(topic)) {
      try {
        this.subscriptions.get(topic)?.unsubscribe();
      } catch {}
    }

    const sub = this.stompClient.subscribe(topic, (message: StompTypes.Message) => {
      try {
        const body = JSON.parse(message.body);
        callback(body);
      } catch {
        callback(message.body);
      }
    });
    this.subscriptions.set(topic, sub);
    return sub;
  }

  subscribe(topic: string, callback: (data: any) => void): StompTypes.Subscription | null {
    this.topicHandlers.set(topic, callback);
    if (this.stompClient && this.isConnectedSubject.value) {
      return this.attachSubscription(topic, callback);
    }
    return null;
  }

  unsubscribe(topic: string): void {
    this.topicHandlers.delete(topic);
    if (this.subscriptions.has(topic)) {
      try {
        this.subscriptions.get(topic)?.unsubscribe();
      } catch {}
      this.subscriptions.delete(topic);
    }
  }

  sendMessage(destination: string, payload: any): void {
    if (this.stompClient && this.isConnectedSubject.value) {
      this.stompClient.send(destination, {}, JSON.stringify(payload));
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.isConnecting = false;
    this.clearReconnectTimer();
    this.topicHandlers.clear();
    this.subscriptions.forEach(sub => {
      try {
        sub.unsubscribe();
      } catch {}
    });
    this.subscriptions.clear();

    if (this.stompClient && this.stompClient.connected) {
      try {
        this.stompClient.disconnect(() => {
          this.isConnectedSubject.next(false);
        });
      } catch {
        this.isConnectedSubject.next(false);
      }
    } else {
      this.isConnectedSubject.next(false);
    }
    this.stompClient = null;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}

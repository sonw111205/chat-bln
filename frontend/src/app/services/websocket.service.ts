import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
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

  constructor(private authService: AuthService) {}

  connect(): void {
    if (this.stompClient && this.isConnectedSubject.value) {
      return;
    }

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
        this.isConnectedSubject.next(true);
      },
      () => {
        this.isConnectedSubject.next(false);
      }
    );
  }

  subscribe(topic: string, callback: (data: any) => void): StompTypes.Subscription | null {
    if (!this.stompClient || !this.isConnectedSubject.value) {
      this.isConnected$.subscribe(connected => {
        if (connected && this.stompClient && !this.subscriptions.has(topic)) {
          const sub = this.stompClient.subscribe(topic, (message: StompTypes.Message) => {
            try {
              const body = JSON.parse(message.body);
              callback(body);
            } catch {
              callback(message.body);
            }
          });
          this.subscriptions.set(topic, sub);
        }
      });
      return null;
    }

    if (this.subscriptions.has(topic)) {
      this.subscriptions.get(topic)?.unsubscribe();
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

  unsubscribe(topic: string): void {
    if (this.subscriptions.has(topic)) {
      this.subscriptions.get(topic)?.unsubscribe();
      this.subscriptions.delete(topic);
    }
  }

  sendMessage(destination: string, payload: any): void {
    if (this.stompClient && this.isConnectedSubject.value) {
      this.stompClient.send(destination, {}, JSON.stringify(payload));
    }
  }

  disconnect(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.subscriptions.clear();

    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.disconnect(() => {
        this.isConnectedSubject.next(false);
      });
    } else {
      this.isConnectedSubject.next(false);
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}

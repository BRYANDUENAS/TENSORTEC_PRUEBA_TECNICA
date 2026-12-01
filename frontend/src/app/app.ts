import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AssistantChat } from './layout/assistant-chat';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AssistantChat],
  template: `
    <header class="topbar">
      <div class="brand">
        <img src="tensortec-logo.png" alt="Tensortec" />
        <span class="divider" aria-hidden="true"></span>
        <span class="app-name">Inventario</span>
      </div>

      <nav aria-label="Secciones">
        <a
          routerLink="/"
          routerLinkActive="active"
          #products="routerLinkActive"
          [routerLinkActiveOptions]="{ exact: true }"
        >
          <i
            [class]="products.isActive ? 'ph-fill ph-package' : 'ph ph-package'"
            aria-hidden="true"
          ></i>
          Productos
        </a>
        <a
          routerLink="/dashboard"
          routerLinkActive="active"
          #dashboard="routerLinkActive"
        >
          <i
            [class]="
              dashboard.isActive ? 'ph-fill ph-chart-bar' : 'ph ph-chart-bar'
            "
            aria-hidden="true"
          ></i>
          Dashboard
        </a>
      </nav>
    </header>

    <main><router-outlet /></main>

    <app-assistant-chat />
  `,
  styles: `
    .topbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      gap: 32px;
      height: 64px;
      padding: 0 32px;
      background: var(--tt-night);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 20px;
    }
    .brand img {
      display: block;
      height: 34px;
      width: auto;
    }
    .divider {
      width: 1px;
      height: 24px;
      background: rgb(255 255 255 / 18%);
    }
    .app-name {
      color: #fff;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    nav {
      display: flex;
      gap: 4px;
    }
    nav a {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 36px;
      padding: 0 14px;
      border-radius: 8px;
      color: var(--tt-nav-inactive);
      font-weight: 500;
      text-decoration: none;
      transition:
        background 120ms,
        color 120ms;
    }
    nav a i {
      font-size: 17px;
    }
    nav a:hover {
      background: rgb(255 255 255 / 6%);
      color: #fff;
    }
    nav a.active {
      background: rgb(255 255 255 / 12%);
      color: #fff;
    }
    nav a:focus-visible {
      outline: 2px solid #fff;
      outline-offset: 2px;
    }
    main {
      max-width: 1280px;
      margin: 0 auto;
      padding: 32px 32px 104px;
    }

    /* Celular: la marca arriba y las secciones como pestañas debajo. */
    @media (max-width: 767px) {
      .topbar {
        display: block;
        height: auto;
        padding: 0;
      }
      .brand {
        gap: 14px;
        height: 56px;
        padding: 0 16px;
      }
      .brand img {
        height: 28px;
      }
      .divider {
        height: 20px;
      }
      nav {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0;
      }
      nav a {
        justify-content: center;
        height: 44px;
        border-radius: 0;
        border-bottom: 2px solid transparent;
      }
      nav a.active {
        background: transparent;
        border-bottom-color: #fff;
      }
      main {
        padding: 20px 16px 96px;
      }
    }
  `,
})
export class App {}

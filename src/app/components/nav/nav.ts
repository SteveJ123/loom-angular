import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-nav',
  styleUrl: './nav.css',
  templateUrl: './nav.html',
})
export class Nav {
private readonly router = inject(Router);
readonly activePage = signal<any>('home');
readonly cart = signal<any[]>([]);

  navigateTo(page: any): void {
    // this.activePage.set(page);
    // window.scrollTo({ top: 0, behavior: 'smooth' });
    const targetPath = page === 'home' ? '/' : `/${page}`;
    this.router.navigate([targetPath])
  }

  readonly cartOpen = signal<boolean>(false);

  readonly cartCount = computed(() =>
    this.cart().reduce((sum, item) => sum + item.quantity, 0)
  );
}

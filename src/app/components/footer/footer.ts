import { Component, signal } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-footer',
  styleUrl: './footer.css',
  templateUrl: './footer.html',
})
export class Footer {
  readonly activePage = signal<any>('home');
  readonly authMode = signal<'signin' | 'signup'>('signin');
  readonly authFromCheckout = signal<boolean>(false);
  
  navigateTo(page: any): void {
    this.activePage.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openAuthPage(mode: 'signin' | 'signup', fromCheckout = false): void {
    this.authMode.set(mode);
    this.authFromCheckout.set(fromCheckout);
    this.activePage.set('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

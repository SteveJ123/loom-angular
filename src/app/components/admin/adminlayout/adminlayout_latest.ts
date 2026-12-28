import { Component, OnInit, inject, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-adminlayout',
  styleUrl: './adminlayout.css',
  templateUrl: './adminlayout__.html',
})
export class Adminlayout {
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  readonly adminLabel = signal<string>('Store Manager');

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const token = localStorage.getItem('token');
    if (token && token !== 'null' && token !== 'undefined') {
      const savedEmail = localStorage.getItem('adminEmail');
      if (savedEmail) {
        this.adminLabel.set(savedEmail);
      }

      if (!this.router.url.startsWith('/admin')) {
        void this.router.navigate(['/admin/products']);
      }
    }
  }
  

  logout(){
     if (isPlatformBrowser(this.platformId)) {
    
      localStorage.removeItem('token');
      localStorage.removeItem('adminEmail');
    }
    
    void this.router.navigate(['/adminlogin']);
   
  }
}

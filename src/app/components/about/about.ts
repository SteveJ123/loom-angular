import { Component, output } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-about',
  styleUrl: './about.css',
  templateUrl: './about.html',
})
export class About {
    readonly shopProducts = output<void>();
  readonly contactUs = output<void>();

}

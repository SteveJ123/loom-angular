import { Component, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

export type PageRoute = 'home' | 'products' | 'about' | 'contact' | 'auth' | 'admin';
export type CategoryFilter = 'all' | 'saree' | 'blouse' | 'household';

interface CraftPillar {
  code: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-about',
  styleUrl: './about.css',
  templateUrl: './about.html',
})
export class About {
     navigate = output<PageRoute>();
  exploreCategory = output<CategoryFilter>();

  readonly pillars: CraftPillar[] = [
    {
      code: '01',
      title: 'Aari & Zardosi Necklines',
      description:
        'Intricate floral vines, cutdana, beadwork, and antique gold & silver motifs crafted with clean edge finishing.',
      imageUrl: '/images/untitled_1.jpg',
      imageAlt: 'Maroon silk blouse frame with gold, pearl, and floral embroidery',
    },
    {
      code: '02',
      title: 'Bridal & Keyhole Cuts',
      description:
        'Statement keyhole backs, scalloped borders, brocade sleeves, and custom tassels tailored for weddings and festive occasions.',
      imageUrl: '/images/WhatsApp Image 2026-12-16 at 9.04.50 AM.jpeg',
      imageAlt: 'Red silk bridal blouse with keyhole back and heavy gold and pearl work',
    },
    {
      code: '03',
      title: 'Jewel-Tone Color Variations',
      description:
        'Available across rich shades including Pink, Purple, Royal Blue, Green, Red, Maroon, and Teal Blue.',
      imageUrl: '/images/WhatsApp Image 2026-12-16 at 9.04.50 AM (1).jpeg',
      imageAlt: 'Embroidered blouses shown across pink, purple, royal blue, green, red, and teal blue',
    },
  ];

}

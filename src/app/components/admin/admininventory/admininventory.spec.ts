import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Admininventory } from './admininventory';

describe('Admininventory', () => {
  let component: Admininventory;
  let fixture: ComponentFixture<Admininventory>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admininventory],
    }).compileComponents();

    fixture = TestBed.createComponent(Admininventory);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

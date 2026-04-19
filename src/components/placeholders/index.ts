import type { Component } from '../types';
import { voidComponent } from './void';
import { baseComponent } from './base';
import { tieredBaseComponent } from './tiered-base';
import { hallComponent } from './hall';
import { corridorComponent } from './corridor';
import { cornerPavilionComponent } from './corner-pavilion';
import { roofComponent } from './roof';
import { doubleEaveRoofComponent } from './double-eave-roof';

export const placeholderComponents: readonly Component[] = [
  voidComponent,
  baseComponent,
  tieredBaseComponent,
  hallComponent,
  corridorComponent,
  cornerPavilionComponent,
  roofComponent,
  doubleEaveRoofComponent,
];

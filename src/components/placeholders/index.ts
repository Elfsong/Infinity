import type { Component } from '../types';
import { voidComponent } from './void';
import { baseComponent } from './base';
import { hallComponent } from './hall';
import { corridorComponent } from './corridor';
import { roofComponent } from './roof';

export const placeholderComponents: readonly Component[] = [
  voidComponent,
  baseComponent,
  hallComponent,
  corridorComponent,
  roofComponent,
];

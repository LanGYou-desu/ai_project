import * as THREE from 'three';

export type ProtagonistId = 'mira' | 'nico';
export type QualityPreset = 'medium' | 'ultra';

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface WeaponSpec {
  id: string;
  name: string;
  slot: number;
  damage: number;
  fireRate: number; // shots per sec
  range: number;
  spread: number;
  pellets: number;
  magSize: number;
  ammo: number;
  reserveAmmo: number;
  infinite: boolean;
  explosive: boolean;
  recoil: number;
}

export type VehicleCategory = 'supercar' | 'muscle' | 'sedan' | 'suv' | 'police' | 'speedboat';

export interface VehicleSpec {
  name: string;
  category: VehicleCategory;
  maxSpeed: number;
  accel: number;
  brake: number;
  turnSpeed: number;
  grip: number;
  mass: number;
  maxHp: number;
  width: number;
  length: number;
  height: number;
  color: number;
  accentColor: number;
}

export interface MissionMarker {
  id: string;
  title: string;
  position: THREE.Vector3;
  color: number;
}

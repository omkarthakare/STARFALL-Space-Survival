import { useEffect, useRef } from 'react';
import type { WeaponId } from '../types/game';
import { soundEngine } from '../services/audio';

export interface InputSnapshot {
  moveX: number;
  moveY: number;
  aimNdcX: number;
  aimNdcY: number;
  firing: boolean;
  boosting: boolean;
  specialPressed: boolean;
  mobileAimAngle: number | null;
  selectedWeaponHotbar: WeaponId | null;
}

const WEAPON_KEYS: Record<string, WeaponId> = {
  Digit1: 'plasma_cannon',
  Digit2: 'laser_blaster',
  Digit3: 'missile_launcher',
  Digit4: 'spread_shot',
  Digit5: 'railgun',
};

export function useInput(onPauseToggle: () => void) {
  const keysRef = useRef<Set<string>>(new Set());
  const mouseFiringRef = useRef(false);
  const aimNdcRef = useRef({ x: 0, y: 0 });
  const specialQueuedRef = useRef(false);
  const weaponQueuedRef = useRef<WeaponId | null>(null);

  // Mobile virtual input state
  const mobileMoveRef = useRef({ x: 0, y: 0 });
  const mobileFireRef = useRef(false);
  const mobileBoostRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock();
      if (e.code === 'Escape') {
        onPauseToggle();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        specialQueuedRef.current = true;
      }
      if (WEAPON_KEYS[e.code]) {
        weaponQueuedRef.current = WEAPON_KEYS[e.code];
      }
      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onMouseMove = (e: MouseEvent) => {
      aimNdcRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      aimNdcRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        soundEngine.unlock();
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button, a, input, select')) return;
        mouseFiringRef.current = true;
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        mouseFiringRef.current = false;
      }
    };

    const onBlur = () => {
      keysRef.current.clear();
      mouseFiringRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onPauseToggle]);

  const pollInput = (): InputSnapshot => {
    const keys = keysRef.current;
    let moveX = 0;
    let moveY = 0;

    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveY += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveY -= 1;

    // Combine with mobile virtual joystick
    if (Math.abs(mobileMoveRef.current.x) > 0.05 || Math.abs(mobileMoveRef.current.y) > 0.05) {
      moveX = mobileMoveRef.current.x;
      moveY = mobileMoveRef.current.y;
    }

    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    const specialPressed = specialQueuedRef.current;
    specialQueuedRef.current = false;

    const selectedWeaponHotbar = weaponQueuedRef.current;
    weaponQueuedRef.current = null;

    const mobileAimAngle =
      Math.hypot(mobileMoveRef.current.x, mobileMoveRef.current.y) > 0.15
        ? Math.atan2(mobileMoveRef.current.x, -mobileMoveRef.current.y)
        : null;

    return {
      moveX,
      moveY,
      aimNdcX: aimNdcRef.current.x,
      aimNdcY: aimNdcRef.current.y,
      firing: mouseFiringRef.current || mobileFireRef.current,
      boosting: keys.has('ShiftLeft') || keys.has('ShiftRight') || mobileBoostRef.current,
      specialPressed,
      mobileAimAngle,
      selectedWeaponHotbar,
    };
  };

  return {
    pollInput,
    setMobileMove: (x: number, y: number) => {
      mobileMoveRef.current.x = x;
      mobileMoveRef.current.y = y;
    },
    setMobileFire: (firing: boolean) => {
      mobileFireRef.current = firing;
    },
    setMobileBoost: (boosting: boolean) => {
      mobileBoostRef.current = boosting;
    },
    triggerMobileSpecial: () => {
      specialQueuedRef.current = true;
    },
  };
}

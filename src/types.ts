/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Profile {
  userId: string;
  displayName: string;
  sports: string[];
  pastInjuries: string;
  chronicDiseases: string;
  weight?: number;
  height?: number;
  createdAt: any;
  tier: 'free' | 'pro';
  scansCount: number;
  lastScanReset?: any;
}

export interface Injury {
  id: string;
  userId: string;
  area: string; // "knee", "shoulder", etc.
  symptoms: string[];
  visualSigns: string[];
  triageResult: {
    diagnosis: string;
    probability: number;
    plan: string[];
    riskLevel: 'low' | 'medium' | 'high';
  };
  bp?: string;
  spo2?: number;
  emergencyEscalated: boolean;
  timestamp: any;
}

export interface RecoveryPlan {
  id: string;
  userId: string;
  injuryId: string;
  area: string;
  diagnosis?: string;
  description?: string;
  startDate: any;
  planSteps: {
    day: number;
    morn?: string;
    aft?: string;
    eve?: string;
    action?: string;
    details?: string;
    completed: boolean;
  }[];
  preventionTips: string[];
  status: 'active' | 'completed';
}

export type BodyPart = 'head' | 'neck' | 'shoulder_left' | 'shoulder_right' | 'chest' | 'back' | 'arm_left' | 'arm_right' | 'hand_left' | 'hand_right' | 'hip' | 'thigh_left' | 'thigh_right' | 'knee_left' | 'knee_right' | 'calf_left' | 'calf_right' | 'foot_left' | 'foot_right';

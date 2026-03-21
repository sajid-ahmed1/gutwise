export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type ComponentType =
  | 'fiber'
  | 'fat'
  | 'dairy'
  | 'gluten'
  | 'spice'
  | 'fodmap'
  | 'processed'
  | 'caffeine'
  | 'alcohol'
  | 'protein'
  | 'sugar'
  | 'artificial';

export type ImpactLevel = 'beneficial' | 'neutral' | 'caution' | 'avoid';

export type RiskLevel = 'low' | 'moderate' | 'high';

export interface FoodComponent {
  name: string;
  type: ComponentType;
  impact: ImpactLevel;
  explanation: string;
}

export interface IdentifiedFood {
  name: string;
  components: FoodComponent[];
  crohnsRiskLevel: RiskLevel;
  riskFactors: string[];
  servingNotes?: string;
}

export interface FoodAnalysis {
  foods: IdentifiedFood[];
  overallRisk: RiskLevel;
  summary: string;
  recommendations: string[];
}

export interface SymptomLog {
  bloating: number; // 0-5
  pain: number; // 0-5
  urgency: number; // 0-5
  nausea: number; // 0-5
  fatigue: number; // 0-5
  loggedAt: string;
  notes: string;
}

export interface FoodEntry {
  id: string;
  timestamp: string;
  imageUrl: string; // base64 data URL
  mealType: MealType;
  notes: string;
  analysis?: FoodAnalysis;
  symptoms?: SymptomLog;
}

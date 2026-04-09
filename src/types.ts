export type Goal = 'lose' | 'maintain' | 'gain';

export interface UserProfile {
  fullName: string;
  age: number;
  height: number;
  weight: number;
  targetWeight: number;
  targetWeeks: number;
  goal: Goal;
  dailyCalorieTarget: number;
  dailyWorkoutMinutes: number;
  excludedExercises: string[];
  workoutCategory?: 'all' | 'cardio' | 'lower' | 'core' | 'upper' | 'legs' | 'calves' | 'arms';
  workoutDifficulty?: 'beginner' | 'intermediate' | 'advanced';
  customWorkouts?: CustomWorkout[];
  profileImage?: string;
  completedDays?: number[];
}

export interface WorkoutLogEntry {
  id?: string;
  firestoreId?: string;
  caloriesBurned: number;
  duration: number;
  timestamp: number;
  day?: number;
}

export interface Recipe {
  id: string;
  name: string;
  calories: number;
  ingredients: string[];
  instructions: string;
  image: string;
  category: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert';
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  unit: string;
}

export interface LogEntry {
  id?: string;
  firestoreId?: string;
  name: string;
  calories: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  timestamp: number;
}

export interface FoodAnalysisResult {
  foodName: string;
  estimatedCalories: number;
  confidence: number;
  description: string;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  category: 'cardio' | 'lower' | 'core' | 'upper' | 'legs' | 'calves' | 'arms';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  videoUrl?: string;
  imageUrl?: string;
  caloriesPerMinute: number;
}

export interface CustomWorkout {
  id: string;
  name: string;
  exercises: {
    exerciseId: string;
    duration: number; // in seconds
    reps?: number;
    sets?: number;
  }[];
}

export interface WorkoutSession {
  day: number;
  exercises: {
    exerciseId: string;
    duration: number; // in seconds
    reps?: number;
  }[];
}

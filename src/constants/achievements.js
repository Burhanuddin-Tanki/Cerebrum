export const ACHIEVEMENTS = [
  { key: 'first_spark', name: 'First Spark', emoji: '✨', rule: 'Take your very first quiz' },
  { key: 'on_a_roll', name: 'On a Roll', emoji: '🛼', rule: 'Complete 5 different topics within a week' },
  { key: 'big_brain', name: 'Big Brain', emoji: '🧠', rule: 'Score 90%+ on any quiz' },
  { key: 'unit_commander', name: 'Unit Commander', emoji: '🎖️', rule: 'Complete every topic and task in a unit' },
  { key: 'subject_conqueror', name: 'Subject Conqueror', emoji: '🏰', rule: 'Complete every topic and task in a subject' },
  { key: 'streak_starter', name: 'Streak Starter', emoji: '🔥', rule: 'Keep a 3-day streak' },
  { key: 'week_warrior', name: 'Week Warrior', emoji: '⚔️', rule: 'Keep a 7-day streak' },
  { key: 'fortnight_fighter', name: 'Fortnight Fighter', emoji: '🛡️', rule: 'Keep a 14-day streak' },
  { key: 'night_owl', name: 'Night Owl', emoji: '🦉', rule: 'Submit a quiz after 11 PM' },
  { key: 'speed_runner', name: 'Speed Runner', emoji: '⚡', rule: 'Finish a quiz in under 3 minutes with 60%+' },
  { key: 'comeback_kid', name: 'Comeback Kid', emoji: '🪃', rule: 'Retake a topic you failed and score 80%+' },
  { key: 'perfectionist', name: 'Perfectionist', emoji: '💯', rule: 'Score 100% on any quiz' },
  { key: 'the_completionist', name: 'The Completionist', emoji: '👑', rule: 'Complete every topic in all 6 subjects' },
]

export const achievementByKey = (key) => ACHIEVEMENTS.find((a) => a.key === key)

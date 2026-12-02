import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw badRequest('Valid activity data is required');
  const { userId, teamId, type, minutes } = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (typeof userId !== 'string' || typeof teamId !== 'string') throw badRequest('A valid userId and teamId are required');
  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) throw badRequest('A valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) throw badRequest('Minutes must be a non-negative number');

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) throw notFound('User or team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw badRequest('Valid team data is required');
  const { name, mascot, members } = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof name !== 'string' || !name.trim()) throw badRequest('Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw badRequest('Team mascot is required');

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) throw badRequest('Team members must be an array');
    memberIds = [];
    for (const member of members) {
      if (typeof member !== 'string' || !mongoose.isValidObjectId(member)) throw badRequest('Team members must contain valid user IDs');
      memberIds.push(new mongoose.Types.ObjectId(member));
    }
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({
    _id: { $in: totals.map((entry) => entry._id) },
  }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw notFound('User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityType = typeof recentActivity?.type === 'string' ? recentActivity.type.toLowerCase() : '';
  const activityFocus = activityType === 'run' ? 'endurance'
    : activityType === 'strength' ? 'strength'
      : activityType === 'cycle' || activityType === 'walk' ? 'cardio'
        : '';
  const goal = typeof user.fitnessGoal === 'string' ? user.fitnessGoal.toLowerCase() : '';
  const focus = activityFocus || goal;

  let workout = focus ? await Workout.findOne({ focus }).lean() : null;
  if (!workout) workout = goal ? await Workout.findOne({ focus: goal }).lean() : null;
  if (!workout) workout = await Workout.findOne().lean();

  if (!workout) return [];
  const reason = activityType
    ? `Recommended for your recent ${activityType} activity and ${focus || 'current'} goal`
    : `Recommended because your fitness goal is ${goal || 'activity improvement'}`;
  return [{ ...workout, reason }];
}

export { User };

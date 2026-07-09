/**
 * Seed script for FlowSync.
 * Run with: npm run seed
 *
 * Creates:
 *  - 3 demo users (alice, bob, carol)
 *  - 1 workspace shared by all
 *  - 1 project "FlowSync Launch" with a default board
 *  - A variety of tasks across lists with different priorities,
 *    due dates, estimates, assignees, and comments - so AI features
 *    and analytics charts have meaningful data immediately.
 */

const bcrypt = require('bcryptjs');
const prisma = require('../src/utils/prisma');

async function main() {
  console.log('Seeding database...');

  const password = await bcrypt.hash('password123', 10);

  const alice = await prisma.user.upsert({
    where: { email: 'alice@flowsync.dev' },
    update: {},
    create: { name: 'Alice Chen', email: 'alice@flowsync.dev', password },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@flowsync.dev' },
    update: {},
    create: { name: 'Bob Martinez', email: 'bob@flowsync.dev', password },
  });

  const carol = await prisma.user.upsert({
    where: { email: 'carol@flowsync.dev' },
    update: {},
    create: { name: 'Carol Singh', email: 'carol@flowsync.dev', password },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: 'FlowSync Demo Team',
      description: 'Demo workspace seeded for showcasing FlowSync',
      members: {
        create: [
          { userId: alice.id, role: 'OWNER' },
          { userId: bob.id, role: 'ADMIN' },
          { userId: carol.id, role: 'MEMBER' },
        ],
      },
    },
  });

  const project = await prisma.project.create({
    data: {
      name: 'FlowSync Launch',
      description: 'Plan and ship the FlowSync v1.0 launch',
      color: '#6366f1',
      workspaceId: workspace.id,
      creatorId: alice.id,
      boards: {
        create: {
          name: 'Main Board',
          lists: {
            create: [
              { name: 'Backlog', position: 0, color: '#94a3b8' },
              { name: 'To Do', position: 1, color: '#60a5fa' },
              { name: 'In Progress', position: 2, color: '#3b82f6' },
              { name: 'In Review', position: 3, color: '#f59e0b' },
              { name: 'Done', position: 4, color: '#22c55e' },
            ],
          },
        },
      },
    },
    include: { boards: { include: { lists: true } } },
  });

  const board = project.boards[0];
  const listByName = (name) => board.lists.find((l) => l.name === name);

  const now = Date.now();
  const days = (n) => new Date(now + n * 24 * 60 * 60 * 1000);

  const tasksData = [
    // Done tasks (for burndown/velocity history)
    { title: 'Set up project repository', list: 'Done', status: 'DONE', priority: 'MEDIUM', estimatedHours: 1, createdOffset: -20, completedOffset: -19, assignees: [alice] },
    { title: 'Design database schema', list: 'Done', status: 'DONE', priority: 'HIGH', estimatedHours: 4, createdOffset: -19, completedOffset: -17, assignees: [alice, bob] },
    { title: 'Implement auth (JWT)', list: 'Done', status: 'DONE', priority: 'HIGH', estimatedHours: 6, createdOffset: -17, completedOffset: -14, assignees: [bob] },
    { title: 'Build Kanban drag-and-drop', list: 'Done', status: 'DONE', priority: 'HIGH', estimatedHours: 8, createdOffset: -15, completedOffset: -10, assignees: [carol] },
    { title: 'Set up CI pipeline', list: 'Done', status: 'DONE', priority: 'MEDIUM', estimatedHours: 3, createdOffset: -12, completedOffset: -8, assignees: [alice] },
    { title: 'Write onboarding docs', list: 'Done', status: 'DONE', priority: 'LOW', estimatedHours: 2, createdOffset: -10, completedOffset: -6, assignees: [carol] },

    // In Review
    { title: 'Code review: Analytics dashboard', list: 'In Review', status: 'IN_REVIEW', priority: 'HIGH', estimatedHours: 3, dueOffset: 2, createdOffset: -5, assignees: [bob, carol] },

    // In Progress
    { title: 'Implement real-time presence (Socket.io)', list: 'In Progress', status: 'IN_PROGRESS', priority: 'HIGH', estimatedHours: 6, dueOffset: 1, createdOffset: -4, assignees: [carol] },
    { title: 'Build AI priority scoring service', list: 'In Progress', status: 'IN_PROGRESS', priority: 'URGENT', estimatedHours: 5, dueOffset: 0, createdOffset: -3, assignees: [alice] },

    // To Do
    { title: 'Add Gantt chart view', list: 'To Do', status: 'TODO', priority: 'MEDIUM', estimatedHours: 8, dueOffset: 5, createdOffset: -2, assignees: [bob] },
    { title: 'Fix mobile responsive layout', list: 'To Do', status: 'TODO', priority: 'HIGH', estimatedHours: 3, dueOffset: 3, createdOffset: -1, assignees: [carol] },
    { title: 'Write unit tests for task API', list: 'To Do', status: 'TODO', priority: 'MEDIUM', estimatedHours: 4, dueOffset: 7, createdOffset: -1, assignees: [bob] },
    { title: 'Polish landing page animations', list: 'To Do', status: 'TODO', priority: 'LOW', estimatedHours: 2, dueOffset: 10, createdOffset: 0, assignees: [] },

    // Backlog
    { title: 'Research video calling integration', list: 'Backlog', status: 'TODO', priority: 'LOW', estimatedHours: 4, createdOffset: 0, assignees: [] },
    { title: 'Plan v2 roadmap', list: 'Backlog', status: 'TODO', priority: 'LOW', estimatedHours: 2, createdOffset: 0, assignees: [alice] },
    { title: 'Overdue: Fix login bug reported by QA', list: 'Backlog', status: 'TODO', priority: 'URGENT', estimatedHours: 1, dueOffset: -2, createdOffset: -18, assignees: [bob] },
  ];

  const createdTasks = {};

  for (const [index, t] of tasksData.entries()) {
    const list = listByName(t.list);
    const task = await prisma.task.create({
      data: {
        title: t.title,
        description: `Auto-seeded task: ${t.title}`,
        status: t.status,
        priority: t.priority,
        position: index,
        estimatedHours: t.estimatedHours,
        dueDate: t.dueOffset !== undefined ? days(t.dueOffset) : null,
        createdAt: t.createdOffset !== undefined ? days(t.createdOffset) : undefined,
        completedAt: t.completedOffset !== undefined ? days(t.completedOffset) : null,
        listId: list.id,
        creatorId: alice.id,
        assignees: {
          create: t.assignees.map((u) => ({ userId: u.id })),
        },
      },
    });
    createdTasks[t.title] = task;
  }

  // Add a dependency: "Build Gantt chart view" depends on "Implement real-time presence"
  await prisma.taskDependency.create({
    data: {
      taskId: createdTasks['Add Gantt chart view'].id,
      dependsOnTaskId: createdTasks['Implement real-time presence (Socket.io)'].id,
    },
  });

  // Add comments to a task for AI summarization demo
  const aiTask = createdTasks['Build AI priority scoring service'];
  await prisma.comment.createMany({
    data: [
      {
        taskId: aiTask.id,
        authorId: alice.id,
        content: 'I think we should weight overdue tasks the heaviest since missing deadlines hurts the team most.',
      },
      {
        taskId: aiTask.id,
        authorId: bob.id,
        content: 'Agreed. We should also give a small boost to tasks already in progress so people finish what they started instead of context switching.',
      },
      {
        taskId: aiTask.id,
        authorId: carol.id,
        content: 'Good point on context switching. Lets also add a quick-win bonus for low-effort tasks under 2 hours so the board feels less overwhelming.',
      },
      {
        taskId: aiTask.id,
        authorId: alice.id,
        content: 'All good ideas - I will implement scoring with overdue priority, in-progress boost, and quick-win bonus this sprint.',
      },
    ],
  });

  console.log('Seed complete!');
  console.log('Demo users (password: "password123"):');
  console.log('  alice@flowsync.dev (OWNER)');
  console.log('  bob@flowsync.dev   (ADMIN)');
  console.log('  carol@flowsync.dev (MEMBER)');
  console.log(`Workspace ID: ${workspace.id}`);
  console.log(`Project ID:   ${project.id}`);
  console.log(`Board ID:     ${board.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

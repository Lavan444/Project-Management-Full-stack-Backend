const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ProFlow Project Management API',
      version: '1.0.0',
      description: 'Production-ready REST API for the ProFlow Project Management application. Supports Projects, Tasks (Kanban), Teams, Timesheets, Notifications, Activities, Real-time Chat, and File Uploads.',
      contact: { name: 'ProFlow Team' },
    },
    servers: [{ url: 'http://localhost:5000', description: 'Development server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['Super Admin', 'Admin', 'Employee', 'Manager', 'Developer', 'Designer'] },
            avatar: { type: 'string', format: 'uri' },
            department: { type: 'string' },
            status: { type: 'string', enum: ['online', 'offline', 'busy'] },
            workload: { type: 'number', minimum: 0, maximum: 100 },
            timezone: { type: 'string' },
          },
        },
        Project: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['Active', 'Completed', 'On Hold', 'At Risk'] },
            health: { type: 'string', enum: ['Healthy', 'At Risk', 'Critical'] },
            progress: { type: 'number', minimum: 0, maximum: 100 },
            startDate: { type: 'string', format: 'date' },
            endDate: { type: 'string', format: 'date' },
            members: { type: 'array', items: { $ref: '#/components/schemas/User' } },
          },
        },
        Task: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            projectId: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['todo', 'in-progress', 'review', 'done'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high'] },
            dueDate: { type: 'string', format: 'date' },
            assigneeIds: { type: 'array', items: { type: 'string' } },
            subtasks: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, completed: { type: 'boolean' } } } },
            labels: { type: 'array', items: { type: 'string' } },
          },
        },
        TimesheetEntry: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            userId: { type: 'string' },
            projectId: { type: 'string' },
            taskId: { type: 'string' },
            date: { type: 'string', example: '2024-03-15' },
            hours: { type: 'number' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
          },
        },
        Notification: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string' },
            message: { type: 'string' },
            type: { type: 'string', enum: ['info', 'success', 'warning', 'error'] },
            category: { type: 'string', enum: ['task', 'project', 'team', 'system'] },
            read: { type: 'boolean' },
          },
        },
        Activity: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            userId: { $ref: '#/components/schemas/User' },
            type: { type: 'string' },
            targetId: { type: 'string' },
            targetName: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication - Register, Login, Logout, Password Reset' },
      { name: 'Projects', description: 'Project management - CRUD, Members, Files, Chat, Activity' },
      { name: 'Tasks', description: 'Task management - CRUD, Status Updates (Kanban), Comments, Attachments' },
      { name: 'Users', description: 'User management - CRUD, Profile, Avatar' },
      { name: 'Timesheets', description: 'Time tracking - Log hours, Approval workflow' },
      { name: 'Notifications', description: 'User notifications - Read/Unread management' },
      { name: 'Activities', description: 'Audit trail - All actions in the system' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);

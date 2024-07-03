// Deployment system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Deployment types
 */
const DEPLOYMENT_TYPES = {
  DEVELOPMENT: 'development',
  STAGING: 'staging',
  PRODUCTION: 'production',
  TESTING: 'testing'
};

/**
 * Deployment status
 */
const DEPLOYMENT_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  ROLLBACK: 'rollback',
  CANCELLED: 'cancelled'
};

/**
 * Deployment system class
 */
class DeploymentSystem {
  constructor() {
    this.deployments = new Map();
    this.environments = new Map();
    this.deploymentHistory = [];
    this.initializeDefaultEnvironments();
  }

  /**
   * Initialize default environments
   */
  initializeDefaultEnvironments() {
    // Development environment
    this.addEnvironment('development', {
      name: 'Development',
      type: DEPLOYMENT_TYPES.DEVELOPMENT,
      url: 'http://localhost:3000',
      database: 'mongodb://localhost:27017/noodles-rpg-dev',
      redis: 'redis://localhost:6379',
      config: {
        logLevel: 'debug',
        enableHotReload: true,
        enableDebugMode: true,
        enableMetrics: false
      }
    });

    // Staging environment
    this.addEnvironment('staging', {
      name: 'Staging',
      type: DEPLOYMENT_TYPES.STAGING,
      url: 'https://staging.noodles-rpg.com',
      database: 'mongodb://staging-db:27017/noodles-rpg-staging',
      redis: 'redis://staging-redis:6379',
      config: {
        logLevel: 'info',
        enableHotReload: false,
        enableDebugMode: false,
        enableMetrics: true
      }
    });

    // Production environment
    this.addEnvironment('production', {
      name: 'Production',
      type: DEPLOYMENT_TYPES.PRODUCTION,
      url: 'https://noodles-rpg.com',
      database: 'mongodb://prod-db:27017/noodles-rpg-prod',
      redis: 'redis://prod-redis:6379',
      config: {
        logLevel: 'warn',
        enableHotReload: false,
        enableDebugMode: false,
        enableMetrics: true,
        enableMonitoring: true
      }
    });

    logger.info('Deployment system initialized with default environments');
  }

  /**
   * Add environment
   */
  addEnvironment(envId, envData) {
    const environment = {
      envId,
      name: envData.name,
      type: envData.type,
      url: envData.url,
      database: envData.database,
      redis: envData.redis,
      config: envData.config,
      status: 'active',
      createdAt: Date.now()
    };

    this.environments.set(envId, environment);
    logger.info('Environment added', { envId, name: environment.name });
  }

  /**
   * Get environment
   */
  getEnvironment(envId) {
    return this.environments.get(envId);
  }

  /**
   * Get all environments
   */
  getAllEnvironments() {
    return Array.from(this.environments.values());
  }

  /**
   * Create deployment
   */
  createDeployment(deploymentData) {
    const deployment = {
      deploymentId: this.generateDeploymentId(),
      environment: deploymentData.environment,
      version: deploymentData.version,
      branch: deploymentData.branch || 'main',
      commit: deploymentData.commit,
      status: DEPLOYMENT_STATUS.PENDING,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      duration: 0,
      logs: [],
      steps: [],
      rollback: null,
      metadata: deploymentData.metadata || {}
    };

    this.deployments.set(deployment.deploymentId, deployment);
    this.deploymentHistory.push(deployment);

    // Emit deployment created event
    eventManager.emit('deployment.created', {
      deploymentId: deployment.deploymentId,
      environment: deployment.environment,
      version: deployment.version
    });

    logger.info('Deployment created', {
      deploymentId: deployment.deploymentId,
      environment: deployment.environment,
      version: deployment.version
    });

    return deployment;
  }

  /**
   * Start deployment
   */
  async startDeployment(deploymentId) {
    const deployment = this.deployments.get(deploymentId);
    if (!deployment) {
      throw new Error('Deployment not found');
    }

    if (deployment.status !== DEPLOYMENT_STATUS.PENDING) {
      throw new Error('Deployment cannot be started');
    }

    deployment.status = DEPLOYMENT_STATUS.IN_PROGRESS;
    deployment.startedAt = Date.now();

    // Emit deployment started event
    eventManager.emit('deployment.started', {
      deploymentId: deployment.deploymentId,
      environment: deployment.environment,
      version: deployment.version
    });

    logger.info('Deployment started', {
      deploymentId: deployment.deploymentId,
      environment: deployment.environment
    });

    try {
      // Execute deployment steps
      await this.executeDeploymentSteps(deployment);
      
      deployment.status = DEPLOYMENT_STATUS.COMPLETED;
      deployment.completedAt = Date.now();
      deployment.duration = deployment.completedAt - deployment.startedAt;

      // Emit deployment completed event
      eventManager.emit('deployment.completed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment,
        version: deployment.version,
        duration: deployment.duration
      });

      logger.info('Deployment completed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment,
        duration: deployment.duration
      });

    } catch (error) {
      deployment.status = DEPLOYMENT_STATUS.FAILED;
      deployment.completedAt = Date.now();
      deployment.duration = deployment.completedAt - deployment.startedAt;
      deployment.error = error.message;

      // Emit deployment failed event
      eventManager.emit('deployment.failed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment,
        version: deployment.version,
        error: error.message
      });

      logger.error('Deployment failed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment,
        error: error.message
      });
    }

    return deployment;
  }

  /**
   * Execute deployment steps
   */
  async executeDeploymentSteps(deployment) {
    const environment = this.environments.get(deployment.environment);
    if (!environment) {
      throw new Error('Environment not found');
    }

    const steps = [
      { name: 'Pre-deployment checks', function: this.preDeploymentChecks.bind(this) },
      { name: 'Build application', function: this.buildApplication.bind(this) },
      { name: 'Run tests', function: this.runTests.bind(this) },
      { name: 'Deploy to environment', function: this.deployToEnvironment.bind(this) },
      { name: 'Health checks', function: this.healthChecks.bind(this) },
      { name: 'Post-deployment tasks', function: this.postDeploymentTasks.bind(this) }
    ];

    for (const step of steps) {
      try {
        deployment.logs.push(`Starting step: ${step.name}`);
        deployment.steps.push({
          name: step.name,
          status: 'running',
          startTime: Date.now()
        });

        await step.function(deployment, environment);

        const stepIndex = deployment.steps.length - 1;
        deployment.steps[stepIndex].status = 'completed';
        deployment.steps[stepIndex].endTime = Date.now();
        deployment.steps[stepIndex].duration = 
          deployment.steps[stepIndex].endTime - deployment.steps[stepIndex].startTime;

        deployment.logs.push(`Completed step: ${step.name}`);

      } catch (error) {
        const stepIndex = deployment.steps.length - 1;
        deployment.steps[stepIndex].status = 'failed';
        deployment.steps[stepIndex].endTime = Date.now();
        deployment.steps[stepIndex].duration = 
          deployment.steps[stepIndex].endTime - deployment.steps[stepIndex].startTime;
        deployment.steps[stepIndex].error = error.message;

        deployment.logs.push(`Failed step: ${step.name} - ${error.message}`);
        throw error;
      }
    }
  }

  /**
   * Pre-deployment checks
   */
  async preDeploymentChecks(deployment, environment) {
    // Check if environment is available
    if (environment.status !== 'active') {
      throw new Error('Environment is not active');
    }

    // Check if version is valid
    if (!deployment.version || deployment.version.length < 3) {
      throw new Error('Invalid version');
    }

    // Check if commit exists
    if (!deployment.commit || deployment.commit.length < 7) {
      throw new Error('Invalid commit hash');
    }

    // Simulate pre-deployment checks
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  /**
   * Build application
   */
  async buildApplication(deployment, environment) {
    // Simulate build process
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Check if build artifacts exist
    const buildArtifacts = ['package.json', 'src/', 'config/', 'scripts/'];
    for (const artifact of buildArtifacts) {
      if (!artifact) {
        throw new Error(`Missing build artifact: ${artifact}`);
      }
    }
  }

  /**
   * Run tests
   */
  async runTests(deployment, environment) {
    // Simulate test execution
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Mock test results
    const testResults = {
      total: 100,
      passed: 95,
      failed: 5,
      skipped: 0
    };

    if (testResults.failed > 10) {
      throw new Error(`Too many test failures: ${testResults.failed}`);
    }
  }

  /**
   * Deploy to environment
   */
  async deployToEnvironment(deployment, environment) {
    // Simulate deployment process
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Check if deployment was successful
    if (environment.type === DEPLOYMENT_TYPES.PRODUCTION) {
      // Additional checks for production
      if (!environment.url || !environment.database) {
        throw new Error('Production environment configuration incomplete');
      }
    }
  }

  /**
   * Health checks
   */
  async healthChecks(deployment, environment) {
    // Simulate health checks
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock health check results
    const healthChecks = {
      database: 'healthy',
      redis: 'healthy',
      api: 'healthy',
      monitoring: 'healthy'
    };

    for (const [service, status] of Object.entries(healthChecks)) {
      if (status !== 'healthy') {
        throw new Error(`Health check failed for ${service}: ${status}`);
      }
    }
  }

  /**
   * Post-deployment tasks
   */
  async postDeploymentTasks(deployment, environment) {
    // Simulate post-deployment tasks
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Update environment status
    environment.lastDeployment = deployment.deploymentId;
    environment.lastDeployedAt = Date.now();
  }

  /**
   * Rollback deployment
   */
  async rollbackDeployment(deploymentId) {
    const deployment = this.deployments.get(deploymentId);
    if (!deployment) {
      throw new Error('Deployment not found');
    }

    if (deployment.status !== DEPLOYMENT_STATUS.COMPLETED) {
      throw new Error('Deployment cannot be rolled back');
    }

    deployment.status = DEPLOYMENT_STATUS.ROLLBACK;
    deployment.rollback = {
      startedAt: Date.now(),
      reason: 'Manual rollback',
      previousVersion: deployment.version
    };

    // Emit rollback started event
    eventManager.emit('deployment.rollback_started', {
      deploymentId: deployment.deploymentId,
      environment: deployment.environment,
      version: deployment.version
    });

    logger.info('Deployment rollback started', {
      deploymentId: deployment.deploymentId,
      environment: deployment.environment
    });

    try {
      // Execute rollback steps
      await this.executeRollbackSteps(deployment);
      
      deployment.rollback.completedAt = Date.now();
      deployment.rollback.duration = 
        deployment.rollback.completedAt - deployment.rollback.startedAt;

      // Emit rollback completed event
      eventManager.emit('deployment.rollback_completed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment,
        version: deployment.version
      });

      logger.info('Deployment rollback completed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment
      });

    } catch (error) {
      deployment.rollback.error = error.message;
      deployment.rollback.failedAt = Date.now();

      logger.error('Deployment rollback failed', {
        deploymentId: deployment.deploymentId,
        environment: deployment.environment,
        error: error.message
      });
    }

    return deployment;
  }

  /**
   * Execute rollback steps
   */
  async executeRollbackSteps(deployment) {
    // Simulate rollback process
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Check if rollback was successful
    if (!deployment.rollback.previousVersion) {
      throw new Error('No previous version to rollback to');
    }
  }

  /**
   * Get deployment
   */
  getDeployment(deploymentId) {
    return this.deployments.get(deploymentId);
  }

  /**
   * Get all deployments
   */
  getAllDeployments() {
    return Array.from(this.deployments.values());
  }

  /**
   * Get deployment history
   */
  getDeploymentHistory(limit = 50) {
    return this.deploymentHistory
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  /**
   * Get deployment statistics
   */
  getDeploymentStatistics() {
    const deployments = this.getAllDeployments();
    const stats = {
      total: deployments.length,
      completed: deployments.filter(d => d.status === DEPLOYMENT_STATUS.COMPLETED).length,
      failed: deployments.filter(d => d.status === DEPLOYMENT_STATUS.FAILED).length,
      inProgress: deployments.filter(d => d.status === DEPLOYMENT_STATUS.IN_PROGRESS).length,
      rollback: deployments.filter(d => d.status === DEPLOYMENT_STATUS.ROLLBACK).length,
      byEnvironment: {},
      averageDuration: 0
    };

    // Group by environment
    for (const deployment of deployments) {
      const env = deployment.environment;
      if (!stats.byEnvironment[env]) {
        stats.byEnvironment[env] = {
          total: 0,
          completed: 0,
          failed: 0
        };
      }
      
      stats.byEnvironment[env].total++;
      if (deployment.status === DEPLOYMENT_STATUS.COMPLETED) {
        stats.byEnvironment[env].completed++;
      } else if (deployment.status === DEPLOYMENT_STATUS.FAILED) {
        stats.byEnvironment[env].failed++;
      }
    }

    // Calculate average duration
    const completedDeployments = deployments.filter(d => d.status === DEPLOYMENT_STATUS.COMPLETED);
    if (completedDeployments.length > 0) {
      stats.averageDuration = completedDeployments.reduce((sum, d) => sum + d.duration, 0) / completedDeployments.length;
    }

    return stats;
  }

  /**
   * Generate deployment ID
   */
  generateDeploymentId() {
    return `deploy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get deployment logs
   */
  getDeploymentLogs(deploymentId) {
    const deployment = this.deployments.get(deploymentId);
    return deployment ? deployment.logs : [];
  }

  /**
   * Get deployment steps
   */
  getDeploymentSteps(deploymentId) {
    const deployment = this.deployments.get(deploymentId);
    return deployment ? deployment.steps : [];
  }
}

/**
 * Create deployment system instance
 */
const deploymentSystem = new DeploymentSystem();

module.exports = {
  DeploymentSystem,
  deploymentSystem,
  DEPLOYMENT_TYPES,
  DEPLOYMENT_STATUS
};

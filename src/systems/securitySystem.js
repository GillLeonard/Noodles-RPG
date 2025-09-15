// Security system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * Security levels
 */
const SECURITY_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

/**
 * Threat types
 */
const THREAT_TYPES = {
  BRUTE_FORCE: 'brute_force',
  SQL_INJECTION: 'sql_injection',
  XSS: 'xss',
  CSRF: 'csrf',
  DDOS: 'ddos',
  MALWARE: 'malware',
  PHISHING: 'phishing',
  DATA_BREACH: 'data_breach',
  UNAUTHORIZED_ACCESS: 'unauthorized_access',
  SUSPICIOUS_ACTIVITY: 'suspicious_activity'
};

/**
 * Security actions
 */
const SECURITY_ACTIONS = {
  BLOCK: 'block',
  WARN: 'warn',
  LOG: 'log',
  NOTIFY: 'notify',
  QUARANTINE: 'quarantine',
  ESCALATE: 'escalate'
};

/**
 * Security system class
 */
class SecuritySystem {
  constructor() {
    this.threats = new Map();
    this.securityRules = new Map();
    this.blockedIPs = new Set();
    this.suspiciousActivities = new Map();
    this.securityLogs = [];
    this.initializeDefaultRules();
  }

  /**
   * Initialize default security rules
   */
  initializeDefaultRules() {
    // Brute force protection rule
    this.addSecurityRule('brute_force_protection', {
      name: 'Brute Force Protection',
      description: 'Protect against brute force attacks',
      type: THREAT_TYPES.BRUTE_FORCE,
      level: SECURITY_LEVELS.HIGH,
      enabled: true,
      conditions: {
        maxAttempts: 5,
        timeWindow: 15 * 60 * 1000, // 15 minutes
        blockDuration: 60 * 60 * 1000 // 1 hour
      },
      actions: [SECURITY_ACTIONS.BLOCK, SECURITY_ACTIONS.LOG, SECURITY_ACTIONS.NOTIFY]
    });

    // SQL injection protection rule
    this.addSecurityRule('sql_injection_protection', {
      name: 'SQL Injection Protection',
      description: 'Protect against SQL injection attacks',
      type: THREAT_TYPES.SQL_INJECTION,
      level: SECURITY_LEVELS.CRITICAL,
      enabled: true,
      conditions: {
        suspiciousPatterns: [
          /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
          /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
          /(\b(OR|AND)\s+['"]\s*=\s*['"])/i,
          /(\b(OR|AND)\s+['"]\s*LIKE\s*['"])/i
        ]
      },
      actions: [SECURITY_ACTIONS.BLOCK, SECURITY_ACTIONS.LOG, SECURITY_ACTIONS.ESCALATE]
    });

    // XSS protection rule
    this.addSecurityRule('xss_protection', {
      name: 'XSS Protection',
      description: 'Protect against Cross-Site Scripting attacks',
      type: THREAT_TYPES.XSS,
      level: SECURITY_LEVELS.HIGH,
      enabled: true,
      conditions: {
        suspiciousPatterns: [
          /<script[^>]*>.*?<\/script>/gi,
          /javascript:/gi,
          /on\w+\s*=/gi,
          /<iframe[^>]*>.*?<\/iframe>/gi
        ]
      },
      actions: [SECURITY_ACTIONS.BLOCK, SECURITY_ACTIONS.LOG, SECURITY_ACTIONS.WARN]
    });

    // Rate limiting rule
    this.addSecurityRule('rate_limiting', {
      name: 'Rate Limiting',
      description: 'Limit request rate per IP address',
      type: THREAT_TYPES.DDOS,
      level: SECURITY_LEVELS.MEDIUM,
      enabled: true,
      conditions: {
        maxRequests: 100,
        timeWindow: 60 * 1000, // 1 minute
        blockDuration: 5 * 60 * 1000 // 5 minutes
      },
      actions: [SECURITY_ACTIONS.BLOCK, SECURITY_ACTIONS.LOG]
    });

    // Suspicious activity rule
    this.addSecurityRule('suspicious_activity', {
      name: 'Suspicious Activity Detection',
      description: 'Detect and respond to suspicious activities',
      type: THREAT_TYPES.SUSPICIOUS_ACTIVITY,
      level: SECURITY_LEVELS.MEDIUM,
      enabled: true,
      conditions: {
        unusualPatterns: [
          'rapid_successive_requests',
          'unusual_user_agent',
          'suspicious_geolocation',
          'unusual_time_patterns'
        ]
      },
      actions: [SECURITY_ACTIONS.LOG, SECURITY_ACTIONS.NOTIFY, SECURITY_ACTIONS.WARN]
    });

    logger.info('Security system initialized with default rules');
  }

  /**
   * Add security rule
   */
  addSecurityRule(ruleId, ruleData) {
    const rule = {
      ruleId,
      name: ruleData.name,
      description: ruleData.description,
      type: ruleData.type,
      level: ruleData.level,
      enabled: ruleData.enabled !== false,
      conditions: ruleData.conditions,
      actions: ruleData.actions,
      createdAt: Date.now()
    };

    this.securityRules.set(ruleId, rule);
    logger.info('Security rule added', { ruleId, name: rule.name });
  }

  /**
   * Check security threat
   */
  async checkSecurityThreat(request, user = null) {
    const threats = [];
    const rules = Array.from(this.securityRules.values()).filter(rule => rule.enabled);

    for (const rule of rules) {
      const threat = await this.evaluateRule(rule, request, user);
      if (threat) {
        threats.push(threat);
      }
    }

    if (threats.length > 0) {
      await this.handleThreats(threats, request, user);
    }

    return threats;
  }

  /**
   * Evaluate security rule
   */
  async evaluateRule(rule, request, user) {
    switch (rule.type) {
      case THREAT_TYPES.BRUTE_FORCE:
        return this.evaluateBruteForceRule(rule, request, user);
      case THREAT_TYPES.SQL_INJECTION:
        return this.evaluateSQLInjectionRule(rule, request, user);
      case THREAT_TYPES.XSS:
        return this.evaluateXSSRule(rule, request, user);
      case THREAT_TYPES.DDOS:
        return this.evaluateRateLimitingRule(rule, request, user);
      case THREAT_TYPES.SUSPICIOUS_ACTIVITY:
        return this.evaluateSuspiciousActivityRule(rule, request, user);
      default:
        return null;
    }
  }

  /**
   * Evaluate brute force rule
   */
  evaluateBruteForceRule(rule, request, user) {
    const ip = this.getClientIP(request);
    const now = Date.now();
    const timeWindow = rule.conditions.timeWindow;
    const maxAttempts = rule.conditions.maxAttempts;

    // Check if IP is already blocked
    if (this.blockedIPs.has(ip)) {
      return {
        ruleId: rule.ruleId,
        type: rule.type,
        level: rule.level,
        description: 'IP address is blocked due to brute force attempts',
        ip,
        timestamp: now
      };
    }

    // Check recent failed attempts
    const recentAttempts = this.getRecentFailedAttempts(ip, timeWindow);
    if (recentAttempts >= maxAttempts) {
      // Block IP
      this.blockedIPs.add(ip);
      setTimeout(() => {
        this.blockedIPs.delete(ip);
      }, rule.conditions.blockDuration);

      return {
        ruleId: rule.ruleId,
        type: rule.type,
        level: rule.level,
        description: 'Brute force attack detected - IP blocked',
        ip,
        timestamp: now,
        attempts: recentAttempts
      };
    }

    return null;
  }

  /**
   * Evaluate SQL injection rule
   */
  evaluateSQLInjectionRule(rule, request, user) {
    const suspiciousPatterns = rule.conditions.suspiciousPatterns;
    const requestData = this.extractRequestData(request);

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(requestData)) {
        return {
          ruleId: rule.ruleId,
          type: rule.type,
          level: rule.level,
          description: 'SQL injection attempt detected',
          pattern: pattern.toString(),
          requestData,
          timestamp: Date.now()
        };
      }
    }

    return null;
  }

  /**
   * Evaluate XSS rule
   */
  evaluateXSSRule(rule, request, user) {
    const suspiciousPatterns = rule.conditions.suspiciousPatterns;
    const requestData = this.extractRequestData(request);

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(requestData)) {
        return {
          ruleId: rule.ruleId,
          type: rule.type,
          level: rule.level,
          description: 'XSS attack attempt detected',
          pattern: pattern.toString(),
          requestData,
          timestamp: Date.now()
        };
      }
    }

    return null;
  }

  /**
   * Evaluate rate limiting rule
   */
  evaluateRateLimitingRule(rule, request, user) {
    const ip = this.getClientIP(request);
    const now = Date.now();
    const timeWindow = rule.conditions.timeWindow;
    const maxRequests = rule.conditions.maxRequests;

    // Check recent requests
    const recentRequests = this.getRecentRequests(ip, timeWindow);
    if (recentRequests >= maxRequests) {
      // Block IP temporarily
      this.blockedIPs.add(ip);
      setTimeout(() => {
        this.blockedIPs.delete(ip);
      }, rule.conditions.blockDuration);

      return {
        ruleId: rule.ruleId,
        type: rule.type,
        level: rule.level,
        description: 'Rate limit exceeded - IP blocked',
        ip,
        timestamp: now,
        requests: recentRequests
      };
    }

    return null;
  }

  /**
   * Evaluate suspicious activity rule
   */
  evaluateSuspiciousActivityRule(rule, request, user) {
    const ip = this.getClientIP(request);
    const userAgent = request.headers['user-agent'];
    const now = Date.now();

    // Check for unusual patterns
    const suspiciousPatterns = rule.conditions.unusualPatterns;
    const detectedPatterns = [];

    // Check rapid successive requests
    const recentRequests = this.getRecentRequests(ip, 60 * 1000); // 1 minute
    if (recentRequests > 50) {
      detectedPatterns.push('rapid_successive_requests');
    }

    // Check unusual user agent
    if (!userAgent || userAgent.length < 10) {
      detectedPatterns.push('unusual_user_agent');
    }

    // Check suspicious geolocation (simplified)
    const country = this.getCountryFromIP(ip);
    if (country === 'UNKNOWN') {
      detectedPatterns.push('suspicious_geolocation');
    }

    // Check unusual time patterns
    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) {
      detectedPatterns.push('unusual_time_patterns');
    }

    if (detectedPatterns.length > 0) {
      return {
        ruleId: rule.ruleId,
        type: rule.type,
        level: rule.level,
        description: 'Suspicious activity detected',
        ip,
        timestamp: now,
        patterns: detectedPatterns
      };
    }

    return null;
  }

  /**
   * Handle security threats
   */
  async handleThreats(threats, request, user) {
    for (const threat of threats) {
      const rule = this.securityRules.get(threat.ruleId);
      if (!rule) continue;

      // Log threat
      this.logSecurityThreat(threat, request, user);

      // Execute actions
      for (const action of rule.actions) {
        await this.executeSecurityAction(action, threat, request, user);
      }

      // Emit security event
      eventManager.emit('security.threat_detected', {
        threat,
        request: this.sanitizeRequest(request),
        user: user ? this.sanitizeUser(user) : null
      });
    }
  }

  /**
   * Execute security action
   */
  async executeSecurityAction(action, threat, request, user) {
    switch (action) {
      case SECURITY_ACTIONS.BLOCK:
        await this.blockIP(threat.ip);
        break;
      case SECURITY_ACTIONS.WARN:
        await this.sendWarning(threat, request, user);
        break;
      case SECURITY_ACTIONS.LOG:
        await this.logSecurityEvent(threat, request, user);
        break;
      case SECURITY_ACTIONS.NOTIFY:
        await this.notifySecurityTeam(threat, request, user);
        break;
      case SECURITY_ACTIONS.QUARANTINE:
        await this.quarantineUser(user);
        break;
      case SECURITY_ACTIONS.ESCALATE:
        await this.escalateThreat(threat, request, user);
        break;
    }
  }

  /**
   * Block IP address
   */
  async blockIP(ip) {
    this.blockedIPs.add(ip);
    logger.warn('IP address blocked', { ip });
  }

  /**
   * Send warning
   */
  async sendWarning(threat, request, user) {
    logger.warn('Security warning sent', {
      threat: threat.type,
      ip: threat.ip,
      userId: user ? user.id : null
    });
  }

  /**
   * Log security event
   */
  async logSecurityEvent(threat, request, user) {
    const logEntry = {
      timestamp: Date.now(),
      threat,
      request: this.sanitizeRequest(request),
      user: user ? this.sanitizeUser(user) : null
    };

    this.securityLogs.push(logEntry);
    logger.info('Security event logged', { threat: threat.type, ip: threat.ip });
  }

  /**
   * Notify security team
   */
  async notifySecurityTeam(threat, request, user) {
    logger.warn('Security team notified', {
      threat: threat.type,
      level: threat.level,
      ip: threat.ip
    });
  }

  /**
   * Quarantine user
   */
  async quarantineUser(user) {
    if (user) {
      logger.warn('User quarantined', { userId: user.id });
    }
  }

  /**
   * Escalate threat
   */
  async escalateThreat(threat, request, user) {
    logger.error('Security threat escalated', {
      threat: threat.type,
      level: threat.level,
      ip: threat.ip
    });
  }

  /**
   * Get client IP address
   */
  getClientIP(request) {
    return request.ip || 
           request.connection.remoteAddress || 
           request.socket.remoteAddress ||
           (request.connection.socket ? request.connection.socket.remoteAddress : null) ||
           '127.0.0.1';
  }

  /**
   * Extract request data for analysis
   */
  extractRequestData(request) {
    const data = {
      url: request.url,
      method: request.method,
      headers: request.headers,
      body: request.body,
      query: request.query,
      params: request.params
    };

    return JSON.stringify(data);
  }

  /**
   * Get recent failed attempts
   */
  getRecentFailedAttempts(ip, timeWindow) {
    const now = Date.now();
    const cutoff = now - timeWindow;
    
    return this.securityLogs.filter(log => 
      log.threat.ip === ip && 
      log.timestamp > cutoff &&
      log.threat.type === THREAT_TYPES.BRUTE_FORCE
    ).length;
  }

  /**
   * Get recent requests
   */
  getRecentRequests(ip, timeWindow) {
    const now = Date.now();
    const cutoff = now - timeWindow;
    
    return this.securityLogs.filter(log => 
      log.request.ip === ip && 
      log.timestamp > cutoff
    ).length;
  }

  /**
   * Get country from IP (simplified)
   */
  getCountryFromIP(ip) {
    // Simplified geolocation - in real implementation, use a geolocation service
    if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
      return 'LOCAL';
    }
    return 'UNKNOWN';
  }

  /**
   * Sanitize request data
   */
  sanitizeRequest(request) {
    return {
      ip: this.getClientIP(request),
      url: request.url,
      method: request.method,
      userAgent: request.headers['user-agent'],
      timestamp: Date.now()
    };
  }

  /**
   * Sanitize user data
   */
  sanitizeUser(user) {
    return {
      id: user.id,
      username: user.username,
      email: user.email ? user.email.replace(/(.{2}).*(@.*)/, '$1***$2') : null
    };
  }

  /**
   * Log security threat
   */
  logSecurityThreat(threat, request, user) {
    const threatEntry = {
      threatId: this.generateThreatId(),
      ...threat,
      request: this.sanitizeRequest(request),
      user: user ? this.sanitizeUser(user) : null,
      timestamp: Date.now()
    };

    this.threats.set(threatEntry.threatId, threatEntry);
    this.securityLogs.push(threatEntry);
  }

  /**
   * Generate threat ID
   */
  generateThreatId() {
    return `threat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get security statistics
   */
  getSecurityStatistics() {
    const threats = Array.from(this.threats.values());
    const rules = Array.from(this.securityRules.values());
    
    const stats = {
      totalThreats: threats.length,
      blockedIPs: this.blockedIPs.size,
      totalRules: rules.length,
      enabledRules: rules.filter(r => r.enabled).length,
      byType: {},
      byLevel: {},
      recentThreats: threats
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 10)
    };

    // Group by type
    for (const threat of threats) {
      const type = threat.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by level
    for (const threat of threats) {
      const level = threat.level;
      if (!stats.byLevel[level]) {
        stats.byLevel[level] = 0;
      }
      stats.byLevel[level]++;
    }

    return stats;
  }

  /**
   * Check if IP is blocked
   */
  isIPBlocked(ip) {
    return this.blockedIPs.has(ip);
  }

  /**
   * Unblock IP
   */
  unblockIP(ip) {
    this.blockedIPs.delete(ip);
    logger.info('IP address unblocked', { ip });
  }

  /**
   * Get security logs
   */
  getSecurityLogs(limit = 100) {
    return this.securityLogs
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }
}

/**
 * Create security system instance
 */
const securitySystem = new SecuritySystem();

module.exports = {
  SecuritySystem,
  securitySystem,
  SECURITY_LEVELS,
  THREAT_TYPES,
  SECURITY_ACTIONS
};

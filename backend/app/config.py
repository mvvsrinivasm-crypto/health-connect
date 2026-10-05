"""
Application configuration.

Loads settings from environment variables with sensible defaults
for local development. Production deployments must set all required
variables via the .env file or system environment.
"""

import os
import re
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


def get_database_url():
    url = os.environ.get('DATABASE_URL')
    if not url:
        raise ValueError("DATABASE_URL environment variable is required")
    
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg2://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg2://", 1)
        
    if "postgresql" in url and "sslmode=require" not in url:
        if "?" in url:
            url += "&sslmode=require"
        else:
            url += "?sslmode=require"
    return url

def get_engine_options():
    try:
        url = get_database_url()
    except ValueError:
        return {}
    if "postgresql" in url:
        return {
            "pool_recycle": 300,
            "pool_size": 5,
            "max_overflow": 5,
            "pool_timeout": 10,
            "connect_args": {
                "connect_timeout": 10,
                "keepalives": 1,
                "keepalives_idle": 30,
                "keepalives_interval": 10,
                "keepalives_count": 5,
            },
        }
    return {}

class Config:
    """Base configuration shared across all environments."""
    
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_SESSION_OPTIONS = {"expire_on_commit": False}
    
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'dev-jwt-secret-change-in-production')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        seconds=int(os.environ.get('JWT_ACCESS_TOKEN_EXPIRES', 3600))
    )
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME = 'Authorization'
    JWT_HEADER_TYPE = 'Bearer'
    
    raw_cors = os.environ.get('CORS_ORIGINS', '*').strip()
    if not raw_cors or raw_cors == '*':
        CORS_ORIGINS = [
            re.compile(r'https://.*\.vercel\.app'),
            re.compile(r'http://localhost:\d+'),
            '*'
        ]
    else:
        parsed_origins = [
            origin.strip().rstrip('/')
            for origin in raw_cors.split(',')
            if origin.strip()
        ]
        CORS_ORIGINS = parsed_origins + [
            re.compile(r'https://.*\.vercel\.app'),
            re.compile(r'http://localhost:\d+'),
        ]
    
    RATELIMIT_STORAGE_URI = os.environ.get('RATELIMIT_STORAGE_URI', 'memory://')
    RATELIMIT_DEFAULT = '200/hour'
    
    TIMEZONE = 'Asia/Kolkata'


class DevelopmentConfig(Config):
    """Development-specific settings."""
    DEBUG = True
    SQLALCHEMY_DATABASE_URI = get_database_url()
    SQLALCHEMY_ENGINE_OPTIONS = get_engine_options()


class TestingConfig(Config):
    """Testing-specific settings."""
    TESTING = True
    SQLALCHEMY_DATABASE_URI = os.environ.get('TEST_DATABASE_URL', 'sqlite:///:memory:')
    SQLALCHEMY_ENGINE_OPTIONS = {}
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(seconds=300)
    RATELIMIT_ENABLED = False


class ProductionConfig(Config):
    """Production-specific settings."""
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = get_database_url()
    SQLALCHEMY_ENGINE_OPTIONS = get_engine_options()
    
    def __init__(self):
        insecure_keys = {
            'dev-secret-key-change-in-production',
            'change-this...',
            'change-this-to-a-random-secret-key',
        }
        if Config.SECRET_KEY in insecure_keys or Config.SECRET_KEY.startswith('change-this'):
            import secrets
            Config.SECRET_KEY = secrets.token_hex(32)
        insecure_jwt = {
            'dev-jwt-secret-change-in-production',
            'change-this...',
            'change-this-to-a-different-random-secret-key',
        }
        if Config.JWT_SECRET_KEY in insecure_jwt or Config.JWT_SECRET_KEY.startswith('change-this'):
            import secrets
            Config.JWT_SECRET_KEY = secrets.token_hex(32)


config_by_name = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
}

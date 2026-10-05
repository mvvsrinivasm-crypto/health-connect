"""
CLI commands for database initialization and seeding.

Usage:
    flask seed
"""

import click
from datetime import date, time, timedelta
from flask.cli import with_appcontext
from .extensions import db
from .models.user import User
from .models.event import Event


def run_seed(quiet=False):
    """Seed initial demo data (Users + Health Camps)."""
    db.create_all()

    def log(msg):
        if not quiet:
            click.echo(msg)

    # 1. Seed Admin
    admin_email = 'admin@healthconnect.org'
    if not User.query.filter_by(email=admin_email).first():
        admin = User(
            email=admin_email,
            full_name='System Administrator',
            phone='+919876543210',
            role='admin'
        )
        admin.set_password('Admin@123')
        db.session.add(admin)
        log(f'Created Admin: {admin_email}')

    # 2. Seed Staff
    staff_members = [
        ('staff1@healthconnect.org', 'Dr. Rajesh Sharma', '+919876543211'),
        ('staff2@healthconnect.org', 'Nurse Anita Roy', '+919876543212'),
    ]
    for email, name, phone in staff_members:
        if not User.query.filter_by(email=email).first():
            staff = User(
                email=email,
                full_name=name,
                phone=phone,
                role='staff'
            )
            staff.set_password('Staff@123')
            db.session.add(staff)
            log(f'Created Staff: {email}')

    # 3. Seed Patients
    patients = [
        ('patient1@healthconnect.org', 'Priya Patel', '+919876543213'),
        ('patient2@healthconnect.org', 'Suresh Kumar', '+919876543214'),
        ('patient3@healthconnect.org', 'Meena Devi', '+919876543215'),
        ('patient4@healthconnect.org', 'Arun Varma', '+919876543216'),
        ('patient5@healthconnect.org', 'Kavita Singh', '+919876543217'),
    ]
    for email, name, phone in patients:
        if not User.query.filter_by(email=email).first():
            patient = User(
                email=email,
                full_name=name,
                phone=phone,
                role='patient'
            )
            patient.set_password('Patient@123')
            db.session.add(patient)
            log(f'Created Patient: {email}')

    # 4. Seed Health Camp Events
    today = date.today()
    sample_camps = [
        {
            'title': 'Community General Health & Vitals Camp',
            'description': 'Free comprehensive health screening including BP, Blood Sugar, BMI assessment, and wellness guidance by medical professionals.',
            'venue': 'Central Community Hall, Sector 4, City Center',
            'date': today + timedelta(days=2),
            'start_time': time(9, 0),
            'end_time': time(14, 0),
            'capacity': 30,
            'avg_consultation_time': 10,
            'event_type': 'Health Camp',
            'status': 'open',
        },
        {
            'title': 'Diabetes & Hypertension Screening Drive',
            'description': 'Specialized checkup for high blood pressure and blood glucose screening, along with customized nutrition counselling.',
            'venue': 'Primary Health Center, Block B, Green Park',
            'date': today + timedelta(days=5),
            'start_time': time(10, 0),
            'end_time': time(15, 0),
            'capacity': 25,
            'avg_consultation_time': 12,
            'event_type': 'Health Camp',
            'status': 'open',
        },
        {
            'title': 'Senior Citizen Wellness & Vaccination Camp',
            'description': 'Routine health checkup, booster vaccination drive, and medication review tailored for senior citizens.',
            'venue': 'Civic Center Auditorium, Main Road',
            'date': today + timedelta(days=8),
            'start_time': time(9, 30),
            'end_time': time(13, 30),
            'capacity': 40,
            'avg_consultation_time': 15,
            'event_type': 'Vaccination',
            'status': 'open',
        },
    ]

    for camp_data in sample_camps:
        if not Event.query.filter_by(title=camp_data['title']).first():
            event = Event(**camp_data)
            db.session.add(event)
            log(f'Created Event: {camp_data["title"]} ({camp_data["status"]})')

    db.session.commit()
    log('Database seed completed successfully.')


@click.command('seed')
@with_appcontext
def seed_db_command():
    """Seed initial demo data (Users + Health Camps)."""
    run_seed(quiet=False)

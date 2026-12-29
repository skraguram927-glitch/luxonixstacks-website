from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import ImageReader
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'seed-assets', 'Luxonixstacks-Company-Profile.pdf')
LOGO = os.path.join(ROOT, 'public', 'assets', 'logo-full.png')
W, H = A4

# Old dark-blue UI theme palette
NAVY = HexColor('#05070d')
NAVY2 = HexColor('#070b14')
PANEL = HexColor('#111c30')
PANEL_2 = HexColor('#0c1526')
CYAN = HexColor('#22d3ee')
CYAN_2 = HexColor('#67e8f9')
BLUE = HexColor('#3b82f6')
WHITE = white
INK = HexColor('#edf3ff')
MUTED = HexColor('#a9b9d0')
MUTED_2 = HexColor('#93a5be')
MUTED_3 = HexColor('#6f819c')
LINE = HexColor('#243149')

c = canvas.Canvas(OUT, pagesize=A4)
c.setTitle('Luxonixstacks LLP — Company Profile')
c.setAuthor('Luxonixstacks LLP')

# ---------------- cover ----------------
c.setFillColor(NAVY); c.rect(0, 0, W, H, fill=1, stroke=0)
c.setFillColor(HexColor('#0b1a33')); c.circle(W * 0.86, H * 0.88, 150, fill=1, stroke=0)
c.setFillColor(HexColor('#0e3a5c')); c.circle(W * 0.1, H * 0.16, 130, fill=1, stroke=0)
c.setFillColor(HexColor('#05070d')); c.circle(W * 0.86, H * 0.88, 105, fill=1, stroke=0)
c.setFillColor(HexColor('#07111f')); c.circle(W * 0.1, H * 0.16, 90, fill=1, stroke=0)
c.setFillColor(CYAN); c.rect(0, H - 5, W, 5, fill=1, stroke=0)
if os.path.exists(LOGO):
    c.drawImage(ImageReader(LOGO), 48, H - 150, width=235, height=117, mask='auto')
c.setStrokeColor(CYAN); c.setLineWidth(2); c.line(48, H - 178, 150, H - 178)
c.setFillColor(CYAN); c.setFont('Helvetica-Bold', 9)
c.drawString(48, H - 210, 'COMPANY PROFILE  ·  2026')
c.setFillColor(WHITE); c.setFont('Helvetica-Bold', 38)
c.drawString(48, H - 275, 'Engineering the')
c.drawString(48, H - 320, 'digital stack that')
c.setFillColor(CYAN_2)
c.drawString(48, H - 365, 'moves business forward.')
c.setFillColor(MUTED); c.setFont('Helvetica', 12)
for i, line in enumerate([
    'Luxonixstacks LLP is a Salem-based IT solutions company building',
    'custom software, cloud platforms, data systems and managed IT for',
    'organisations that value clarity, quality and long-term partnership.'
]):
    c.drawString(48, H - 405 - i * 18, line)

# certification chips
chips = ['MCA Registered', 'MSME Registered', 'ISO 9001:2015 (Non-IAF)', 'Startup India']
x = 48
for chip in chips:
    tw = c.stringWidth(chip, 'Helvetica-Bold', 8.5) + 22
    c.setFillColor(HexColor('#0f1c31')); c.roundRect(x, H - 500, tw, 24, 6, fill=1, stroke=0)
    c.setStrokeColor(HexColor('#28405f')); c.setLineWidth(0.8); c.roundRect(x, H - 500, tw, 24, 6, fill=0, stroke=1)
    c.setFillColor(HexColor('#cffafe')); c.setFont('Helvetica-Bold', 8.5); c.drawString(x + 11, H - 492, chip)
    x += tw + 8

# cover footer
c.setStrokeColor(HexColor('#1e2b45')); c.setLineWidth(0.8); c.line(48, 150, W - 48, 150)
c.setFillColor(HexColor('#7f91ab')); c.setFont('Helvetica-Bold', 8); c.drawString(48, 128, 'HEAD OFFICE')
c.setFillColor(WHITE); c.setFont('Helvetica', 10.5)
c.drawString(48, 110, 'Mallur, Salem, Tamil Nadu 636203')
c.drawString(48, 93, 'luxonixstacks@gmail.com   ·   +91 93423 20225')
c.setFillColor(HexColor('#7f91ab')); c.setFont('Helvetica', 8.5)
c.drawRightString(W - 48, 93, 'Salem · Tamil Nadu · India')
c.drawRightString(W - 48, 128, 'LUXONIXSTACKS LLP')
c.showPage()

# ---------------- page 2 ----------------
c.setFillColor(NAVY2); c.rect(0, 0, W, H, fill=1, stroke=0)
c.setFillColor(CYAN); c.rect(0, H - 4, W, 4, fill=1, stroke=0)
c.setFillColor(WHITE); c.setFont('Helvetica-Bold', 23); c.drawString(48, H - 68, 'Who we are')
c.setFillColor(MUTED); c.setFont('Helvetica', 10.5)
about = [
    'Luxonixstacks IT Solutions is a Salem-based technology company building dependable',
    'software, cloud and data systems for organisations that value clarity, quality and',
    'long-term partnership. We combine senior engineering with disciplined delivery, so',
    'every solution is documented, secure and ready to scale.'
]
for i, line in enumerate(about):
    c.drawString(48, H - 94 - i * 16, line)

# mission / vision cards
def card(x, y, w, h, title, body_lines):
    c.setFillColor(PANEL); c.setStrokeColor(LINE); c.setLineWidth(0.8)
    c.roundRect(x, y, w, h, 10, fill=1, stroke=1)
    c.setFillColor(CYAN); c.setFont('Helvetica-Bold', 8); c.drawString(x + 16, y + h - 22, title.upper())
    c.setFillColor(HexColor('#c3d0e2')); c.setFont('Helvetica', 9.5)
    for i, line in enumerate(body_lines):
        c.drawString(x + 16, y + h - 42 - i * 14, line)

card(48, H - 282, 245, 118, 'Our mission', ['To make enterprise-grade software, cloud', 'and data capability accessible to ambitious', 'organisations across Tamil Nadu and beyond.'])
card(307, H - 282, 240, 118, 'Our vision', ['To be the most trusted technology partner', 'for growing businesses — known for', 'engineering depth, transparent delivery', 'and measurable outcomes.'])

c.setFillColor(WHITE); c.setFont('Helvetica-Bold', 17); c.drawString(48, H - 334, 'What we do')
services = [
    ('Custom Software Engineering', 'Web platforms, internal tools and APIs built around your workflows.'),
    ('Cloud & DevOps', 'Scalable infrastructure, CI/CD, containers, backups and monitoring.'),
    ('Data & Analytics', 'SQL databases, dashboards, ETL pipelines and data governance.'),
    ('Web & Mobile Experiences', 'High-performance websites, customer portals and cross-platform apps.'),
    ('IT Consulting & Staffing', 'Technology roadmaps, architecture reviews and embedded engineers.'),
    ('Managed IT & Security', 'Monitoring, patching, identity, backup and practical hardening.'),
]
col_w = 245; row_h = 66
for idx, (title, desc) in enumerate(services):
    col = idx % 2; row = idx // 2
    x = 48 + col * (col_w + 14); y = H - 370 - row * row_h
    c.setFillColor(PANEL); c.setStrokeColor(LINE); c.setLineWidth(0.8); c.roundRect(x, y - 48, col_w, 56, 8, fill=1, stroke=1)
    c.setFillColor(CYAN); c.rect(x, y - 48, 3, 56, fill=1, stroke=0)
    c.setFillColor(WHITE); c.setFont('Helvetica-Bold', 10.5); c.drawString(x + 14, y - 12, title)
    c.setFillColor(MUTED); c.setFont('Helvetica', 8.8)
    words = desc.split(); lines = []; cur = ''
    for w in words:
        if len(cur) + len(w) + 1 <= 52: cur = (cur + ' ' + w).strip()
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    for i, line in enumerate(lines[:2]): c.drawString(x + 14, y - 27 - i * 12, line)

# certifications
c.setFillColor(WHITE); c.setFont('Helvetica-Bold', 17); c.drawString(48, H - 597, 'Certifications & registrations')
certs = [('MCA', 'Ministry of Corporate Affairs'), ('MSME', 'Government of India'), ('ISO 9001:2015', 'Non-IAF certified'), ('Startup India', 'Recognised innovator')]
x = 48
for code, sub in certs:
    w = 119
    c.setFillColor(PANEL_2); c.setStrokeColor(HexColor('#28405f')); c.setLineWidth(0.8)
    c.roundRect(x, H - 677, w, 56, 8, fill=1, stroke=1)
    c.setFillColor(CYAN_2); c.setFont('Helvetica-Bold', 12); c.drawString(x + 12, H - 645, code)
    c.setFillColor(MUTED); c.setFont('Helvetica', 7.4); c.drawString(x + 12, H - 660, sub)
    x += w + 8

# contact footer card
c.setFillColor(PANEL); c.setStrokeColor(HexColor('#28405f')); c.setLineWidth(0.8)
c.roundRect(48, 48, W - 96, 76, 10, fill=1, stroke=1)
c.setFillColor(WHITE); c.setFont('Helvetica-Bold', 12); c.drawString(64, 98, 'Let’s build what comes next.')
c.setFillColor(MUTED); c.setFont('Helvetica', 8.8)
c.drawString(64, 82, 'Mallur, Salem, Tamil Nadu 636203')
c.drawString(64, 67, 'luxonixstacks@gmail.com   ·   +91 93423 20225')
c.setFillColor(CYAN_2); c.setFont('Helvetica-Bold', 8.5); c.drawRightString(W - 64, 82, 'VERIFY CERTIFICATES')
c.setFillColor(MUTED); c.setFont('Helvetica', 8.2); c.drawRightString(W - 64, 67, 'Public verification on request')
c.setFillColor(MUTED_3); c.setFont('Helvetica', 7.5); c.drawString(48, 28, 'Luxonixstacks LLP  ·  Company Profile  ·  Page 2')
c.showPage()
c.save()
print('written', OUT, os.path.getsize(OUT), 'bytes')

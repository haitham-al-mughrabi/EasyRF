import os
from docx import Document
from docx.oxml.ns import qn
from docx.shared import Pt
from robot.api.deco import keyword, library
from PIL import Image, ImageDraw, ImageFont, features

# Check PIL capabilities
try:
    HAS_RAQM = features.check('raqm')
except Exception:
    HAS_RAQM = False

# Try to import arabic reshaper for fallback
try:
    import arabic_reshaper
    from bidi.algorithm import get_display
    HAS_RESHAPER = True
except ImportError:
    HAS_RESHAPER = False
    arabic_reshaper = None
    get_display = None

print(f"DEBUG: raqm support: {HAS_RAQM}, reshaper fallback: {HAS_RESHAPER}")


@library(doc_format='ROBOT')
class FileGenerator:
    """
    Utility class for generating files (PDF, DOCX, TXT, PNG, JPG).
    Supports Arabic text with proper fallbacks.
    """

    def __init__(self):
        self.original_text = None
        self.extension = None
        self.output_path = None
        self.file_name = None
        
        # Setup font paths
        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
        self.fonts_dir = os.path.join(project_root, "Resources", "Fonts")
        
        self.font_paths = [
            os.path.join(self.fonts_dir, "baz-light.ttf"),
            os.path.join(self.fonts_dir, "narm.regular.ttf"),
            os.path.join(self.fonts_dir, "amiri.ttf"),
            # System font fallbacks
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",           # Linux
            "/usr/share/fonts/truetype/freefont/FreeSans.ttf",           # Linux
            "/System/Library/Fonts/Helvetica.ttc",                        # macOS
            "/System/Library/Fonts/Supplemental/Arial.ttf",               # macOS
            "C:/Windows/Fonts/arial.ttf",                              # Windows
            "C:/Windows/Fonts/segoeui.ttf",                            # Windows
        ]
        
        self._available_font = self._find_working_font()

    def _find_working_font(self):
        """Find first available and working font."""
        for path in self.font_paths:
            if os.path.exists(path):
                try:
                    # Test that font actually works
                    test_font = ImageFont.truetype(path, 24)
                    img = Image.new('RGB', (100, 50), 'white')
                    draw = ImageDraw.Draw(img)
                    draw.text((0, 0), "Test", font=test_font, fill='black')
                    print(f"DEBUG: Using font: {path}")
                    return path
                except Exception as e:
                    print(f"DEBUG: Font {path} failed test: {e}")
                    continue
        
        print("WARNING: No working font found, using PIL default")
        return None

    def _load_font(self, size: int):
        """Load font with proper fallback."""
        if self._available_font:
            try:
                return ImageFont.truetype(self._available_font, size)
            except Exception as e:
                print(f"DEBUG: Font load error: {e}")
        
        # Fallback to default
        try:
            return ImageFont.load_default(size=size)
        except TypeError:
            # Older PIL versions
            return ImageFont.load_default()

    def _contains_arabic(self, text: str) -> bool:
        """Check if text contains Arabic characters."""
        if not text:
            return False
        for char in str(text):
            code = ord(char)
            # Arabic Unicode ranges
            if (0x0600 <= code <= 0x06FF or   # Arabic
                0x0750 <= code <= 0x077F or   # Arabic Supplement
                0x08A0 <= code <= 0x08FF or   # Arabic Extended-A
                0xFB50 <= code <= 0xFDFF or   # Arabic Presentation Forms-A
                0xFE70 <= code <= 0xFEFF):    # Arabic Presentation Forms-B
                return True
        return False

    def _prepare_arabic_text(self, text: str) -> str:
        """Reshape Arabic text for proper display when raqm is not available."""
        if not HAS_RESHAPER:
            print("WARNING: arabic-reshaper not installed. Run: pip install arabic-reshaper python-bidi")
            return text
        
        try:
            reshaped = arabic_reshaper.reshape(text)
            return get_display(reshaped)
        except Exception as e:
            print(f"DEBUG: Arabic reshape failed: {e}")
            return text

    def _get_text_size(self, draw, text: str, font) -> tuple:
        """Get text width and height safely."""
        try:
            bbox = draw.textbbox((0, 0), text, font=font)
            return bbox[2] - bbox[0], bbox[3] - bbox[1]
        except Exception:
            # Fallback for older PIL
            try:
                return draw.textsize(text, font=font)
            except Exception:
                return len(text) * 20, 30  # Rough estimate

    def _wrap_text_simple(self, text: str, font, max_width: int, draw) -> list:
        """Simple text wrapping without direction parameter."""
        words = text.split(' ')
        lines = []
        current_line = []
        
        for word in words:
            test_line = ' '.join(current_line + [word])
            width, _ = self._get_text_size(draw, test_line, font)
            
            if width <= max_width:
                current_line.append(word)
            else:
                if current_line:
                    lines.append(' '.join(current_line))
                current_line = [word]
        
        if current_line:
            lines.append(' '.join(current_line))
        
        return lines if lines else [text]

    @keyword('Generate Custom New File')
    def create_file(self, extension: str, output_path: str, 
                    text: str = "Generated by Automation script",
                    file_name: str = "generated_file") -> str:
        """
        Generate a new file with the specified extension.

        Supported formats: jpg, png, pdf, txt, docx

        Parameters:
        - extension: File extension (pdf, docx, txt, png, jpg)
        - output_path: Directory for output file
        - text: Content to write
        - file_name: Output filename (without extension)

        Returns:
        - Full path to generated file

        Example:
        | ${path}= | Generate Custom New File | png | /output | Hello World | test |
        """
        os.makedirs(output_path, exist_ok=True)
        
        # Store as string, preserve original
        self.original_text = str(text)
        self.extension = extension.lower().strip()
        self.output_path = output_path
        self.file_name = file_name
        
        # Debug output
        print(f"DEBUG: Creating {self.extension} file")
        print(f"DEBUG: Text: '{self.original_text[:100]}...' (len={len(self.original_text)})")
        print(f"DEBUG: Contains Arabic: {self._contains_arabic(self.original_text)}")
        
        return self._generate_file()

    def _generate_file(self) -> str:
        generators = {
            'pdf': self._generate_pdf,
            'docx': self._generate_word,
            'txt': self._generate_txt,
            'png': lambda: self._generate_image('png'),
            'jpg': lambda: self._generate_image('jpg'),
            'jpeg': lambda: self._generate_image('jpg'),
        }
        
        if self.extension not in generators:
            raise ValueError(f"Unsupported extension: {self.extension}. Supported: {list(generators.keys())}")
        
        return generators[self.extension]()

    def _generate_pdf(self) -> str:
        """Generate PDF file."""
        output_file = os.path.join(self.output_path, f"{self.file_name}.pdf")
        
        # A4 at 150 DPI
        width, height = 1240, 1754
        
        img = Image.new('RGB', (width, height), 'white')
        draw = ImageDraw.Draw(img)
        
        font_size = 40
        font = self._load_font(font_size)
        
        # Prepare text
        is_arabic = self._contains_arabic(self.original_text)
        if is_arabic and not HAS_RAQM:
            display_text = self._prepare_arabic_text(self.original_text)
        else:
            display_text = self.original_text
        
        # Wrap text
        margin = 100
        max_width = width - (2 * margin)
        lines = self._wrap_text_simple(display_text, font, max_width, draw)
        
        # Calculate layout
        line_height = font_size + 20
        total_height = len(lines) * line_height
        start_y = (height - total_height) / 2
        
        # Draw each line (NO direction parameter!)
        for i, line in enumerate(lines):
            text_width, _ = self._get_text_size(draw, line, font)
            x = (width - text_width) / 2
            y = start_y + (i * line_height)
            
            # Simple draw - NO direction parameter
            if is_arabic and HAS_RAQM:
                # Only use direction if we have raqm support
                try:
                    draw.text((x, y), line, fill='black', font=font, direction='rtl')
                except TypeError:
                    draw.text((x, y), line, fill='black', font=font)
            else:
                draw.text((x, y), line, fill='black', font=font)
        
        img.save(output_file, 'PDF', resolution=150)
        print(f"DEBUG: Saved PDF to {output_file}")
        return output_file

    def _generate_word(self) -> str:
        """Generate Word document."""
        output_file = os.path.join(self.output_path, f"{self.file_name}.docx")
        
        doc = Document()
        para = doc.add_paragraph()
        run = para.add_run(self.original_text)
        run.bold = True
        run.font.size = Pt(18)
        
        # Set RTL for Arabic
        if self._contains_arabic(self.original_text):
            try:
                from docx.oxml import parse_xml
                pPr = para._element.get_or_add_pPr()
                bidi = parse_xml(r'<w:bidi xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>')
                pPr.append(bidi)
            except Exception as e:
                print(f"DEBUG: Could not set RTL: {e}")
        
        para.alignment = 1  # Center
        doc.save(output_file)
        print(f"DEBUG: Saved DOCX to {output_file}")
        return output_file

    def _generate_txt(self) -> str:
        """Generate plain text file."""
        output_file = os.path.join(self.output_path, f"{self.file_name}.txt")
        with open(output_file, "w", encoding="utf-8") as f:
            f.write(self.original_text)
        print(f"DEBUG: Saved TXT to {output_file}")
        return output_file

    def _generate_image(self, ext: str) -> str:
        """Generate PNG or JPG image."""
        output_file = os.path.join(self.output_path, f"{self.file_name}.{ext}")
        output_file = output_file.replace(' ', '_')
        
        width, height = 1200, 900
        
        img = Image.new('RGB', (width, height), 'white')
        draw = ImageDraw.Draw(img)
        
        # Draw decorative box
        box_margin = 50
        draw.rectangle(
            [box_margin, height//2 - 100, width - box_margin, height//2 + 100],
            fill=(255, 255, 230),
            outline='black',
            width=2
        )
        
        font_size = 48
        font = self._load_font(font_size)
        
        # Prepare text
        is_arabic = self._contains_arabic(self.original_text)
        if is_arabic and not HAS_RAQM:
            display_text = self._prepare_arabic_text(self.original_text)
        else:
            display_text = self.original_text
        
        # Wrap text
        margin = 80
        max_width = width - (2 * margin)
        lines = self._wrap_text_simple(display_text, font, max_width, draw)
        
        # Calculate layout
        line_height = font_size + 15
        total_height = len(lines) * line_height
        start_y = (height - total_height) / 2
        
        # Draw text (NO direction parameter for non-Arabic!)
        for i, line in enumerate(lines):
            text_width, _ = self._get_text_size(draw, line, font)
            x = (width - text_width) / 2
            y = start_y + (i * line_height)
            
            if is_arabic and HAS_RAQM:
                try:
                    draw.text((x, y), line, fill='black', font=font, direction='rtl')
                except TypeError:
                    draw.text((x, y), line, fill='black', font=font)
            else:
                # Standard draw without direction parameter
                draw.text((x, y), line, fill='black', font=font)
        
        # Save
        if ext == 'jpg':
            img.save(output_file, 'JPEG', quality=95)
        else:
            img.save(output_file, 'PNG')
        
        print(f"DEBUG: Saved {ext.upper()} to {output_file}")
        return output_file
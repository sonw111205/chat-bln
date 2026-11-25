package nhom3.chatbln.controller;

import nhom3.chatbln.dto.UploadResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/uploads")
public class UploadController {

    private static final Set<String> SAFE_IMAGE_MIMES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp", "image/heic", "image/heif"
    );

    private static final Set<String> SAFE_VIDEO_MIMES = Set.of(
            "video/mp4", "video/webm", "video/ogg", "video/quicktime", "video/3gpp"
    );

    private static final Set<String> IMAGE_EXTENSIONS = Set.of(
            ".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif"
    );

    private static final Set<String> VIDEO_EXTENSIONS = Set.of(
            ".mp4", ".webm", ".ogg", ".mov", ".m4v", ".3gp"
    );

    private final Path uploadDir = Paths.get("uploads").toAbsolutePath().normalize();

    public UploadController() throws IOException {
        Files.createDirectories(this.uploadDir);
    }

    @PostMapping
    public ResponseEntity<UploadResponse> uploadFile(@RequestParam("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Tệp tải lên không được để trống");
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "attachment";
        String baseName = Paths.get(rawName).getFileName().toString();
        String safeName = baseName.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (safeName.isBlank()) {
            safeName = "file";
        }

        // Đổi đuôi nguy hiểm tránh XSS khi mở trực tiếp
        String lower = safeName.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm") || lower.endsWith(".svg") || lower.endsWith(".js")) {
            safeName = safeName + ".txt";
        }

        String storedName = UUID.randomUUID().toString().substring(0, 12) + "_" + safeName;
        Path target = this.uploadDir.resolve(storedName).normalize();
        if (!target.startsWith(this.uploadDir)) {
            throw new IllegalArgumentException("Tên tệp không hợp lệ");
        }

        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        String mime = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "application/octet-stream";
        String ext = "";
        int dotIdx = lower.lastIndexOf('.');
        if (dotIdx >= 0) {
            ext = lower.substring(dotIdx);
        }

        String kind = "FILE";
        if (SAFE_IMAGE_MIMES.contains(mime) || (!lower.endsWith(".txt") && IMAGE_EXTENSIONS.contains(ext))) {
            kind = "IMAGE";
        } else if (SAFE_VIDEO_MIMES.contains(mime) || (!lower.endsWith(".txt") && VIDEO_EXTENSIONS.contains(ext))) {
            kind = "VIDEO";
        }

        long bytes = file.getSize();
        String sizeLabel = bytes >= 1024 * 1024
                ? String.format(Locale.US, "%.1f MB", bytes / (1024.0 * 1024.0))
                : Math.max(1, Math.round(bytes / 1024.0)) + " KB";

        UploadResponse response = new UploadResponse(
                "/uploads/" + storedName,
                baseName,
                sizeLabel,
                mime,
                kind
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}

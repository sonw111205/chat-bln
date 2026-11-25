package nhom3.chatbln.dto;

public class UploadResponse {
    private String url;
    private String fileName;
    private String fileSize;
    private String contentType;
    private String kind;

    public UploadResponse() {
    }

    public UploadResponse(String url, String fileName, String fileSize, String contentType, String kind) {
        this.url = url;
        this.fileName = fileName;
        this.fileSize = fileSize;
        this.contentType = contentType;
        this.kind = kind;
    }

    public String getUrl() {
        return url;
    }

    public String getFileName() {
        return fileName;
    }

    public String getFileSize() {
        return fileSize;
    }

    public String getContentType() {
        return contentType;
    }

    public String getKind() {
        return kind;
    }
}

import { Test, TestingModule } from "@nestjs/testing";
import {
  HttpStatus,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from "@nestjs/common";
import * as crypto from "crypto";
import type { Request, Response } from "express";
import { MediaController } from "./media.controller";
import { MediaService } from "./media.service";
import {
  MediaPurpose,
  MAX_MEDIA_FILE_SIZE_BYTES,
} from "@urticketbuddy/contracts";

describe("MediaController", () => {
  let controller: MediaController;
  let service: MediaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [
        {
          provide: MediaService,
          useValue: {
            generateUploadUrl: jest.fn().mockResolvedValue({
              uploadUrl:
                "http://localhost:3000/api/v1/media/upload/event_banner/mock.png",
              fileKey: "event_banner/mock.png",
              cdnUrl: "http://localhost:3000/media/event_banner/mock.png",
              expiresInSeconds: 900,
              headers: { "Content-Type": "image/png" },
            }),
            saveLocalFile: jest.fn().mockResolvedValue({
              fileKey: "event_banner/mock.png",
              size: 1024,
            }),
            getLocalFile: jest.fn(),
            verifyLocalToken: jest.fn().mockReturnValue(true),
          },
        },
      ],
    }).compile();

    controller = module.get<MediaController>(MediaController);
    service = module.get<MediaService>(MediaService);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("generateUploadUrl", () => {
    it("should delegate to mediaService.generateUploadUrl", async () => {
      const dto = {
        filename: "test.png",
        mimeType: "image/png" as const,
        fileSize: 1024,
        purpose: MediaPurpose.EVENT_BANNER,
      };

      const result = await controller.generateUploadUrl(dto);
      expect(result).toBeDefined();
      expect(service.generateUploadUrl).toHaveBeenCalledWith(dto);
      expect(result.fileKey).toBe("event_banner/mock.png");
    });
  });

  describe("handleLocalUpload", () => {
    it("should throw BadRequestException if token is missing", async () => {
      const mockReq = {} as unknown as Request;
      await expect(
        controller.handleLocalUpload(
          "event_banner",
          "file.png",
          "",
          "12345",
          mockReq,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it("should save file buffer and return fileKey and size", async () => {
      const stream = (async function* () {
        yield Buffer.from("chunk1");
        yield Buffer.from("chunk2");
      })();
      const mockReq = Object.assign(stream, {
        headers: { "content-type": "image/png" },
      }) as unknown as Request;

      const result = await controller.handleLocalUpload(
        "event_banner",
        "mock.png",
        "valid-token",
        "1234567890",
        mockReq,
      );

      expect(result.fileKey).toBe("event_banner/mock.png");
      expect(service.saveLocalFile).toHaveBeenCalled();
    });

    it("should reject invalid upload token before reading stream", async () => {
      jest.spyOn(service, "verifyLocalToken").mockReturnValueOnce(false);
      let iterated = false;
      const stream = (async function* () {
        iterated = true;
        yield Buffer.from("should-not-be-read");
      })();
      const mockReq = Object.assign(stream, {
        headers: { "content-type": "image/png" },
      }) as unknown as Request;

      await expect(
        controller.handleLocalUpload(
          "event_banner",
          "mock.png",
          "bad-token",
          "1234567890",
          mockReq,
        ),
      ).rejects.toThrow(UnauthorizedException);
      expect(iterated).toBe(false);
    });

    it("should abort stream immediately when upload exceeds MAX_MEDIA_FILE_SIZE_BYTES", async () => {
      const oversizeChunk = Buffer.alloc(MAX_MEDIA_FILE_SIZE_BYTES + 1);
      const stream = (async function* () {
        yield oversizeChunk;
      })();
      const mockReq = Object.assign(stream, {
        headers: { "content-type": "image/png" },
      }) as unknown as Request;

      await expect(
        controller.handleLocalUpload(
          "event_banner",
          "huge.png",
          "valid-token",
          "1234567890",
          mockReq,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(service.saveLocalFile).not.toHaveBeenCalled();
    });
  });

  describe("serveMedia", () => {
    it("should throw NotFoundException if file does not exist", async () => {
      jest.spyOn(service, "getLocalFile").mockReturnValue(null);
      const mockReq = { headers: {} } as unknown as Request;
      const mockRes = {} as unknown as Response;

      await expect(
        controller.serveMedia(
          "event_banner",
          "non-existent.png",
          mockReq,
          mockRes,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it("should return HTTP 304 if If-None-Match matches ETag", async () => {
      const fileBuffer = Buffer.from("sample-image-content");
      jest.spyOn(service, "getLocalFile").mockReturnValue({
        buffer: fileBuffer,
        mimeType: "image/png",
      });

      // MD5 of sample-image-content
      const expectedEtag = `"${crypto.createHash("md5").update(fileBuffer).digest("hex")}"`;

      const mockReq = {
        headers: { "if-none-match": expectedEtag },
      } as unknown as Request;
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        end: jest.fn(),
      } as unknown as Response;

      await controller.serveMedia("event_banner", "test.png", mockReq, mockRes);
      expect(mockRes.status).toHaveBeenCalledWith(HttpStatus.NOT_MODIFIED);
      expect(mockRes.end).toHaveBeenCalled();
    });

    it("should set CDN cache headers and return file buffer", async () => {
      const fileBuffer = Buffer.from("sample-image-content");
      jest.spyOn(service, "getLocalFile").mockReturnValue({
        buffer: fileBuffer,
        mimeType: "image/png",
      });

      const setHeaders: Record<string, string> = {};
      const mockReq = { headers: {} } as unknown as Request;
      const mockRes = {
        setHeader: jest.fn((k: string, v: string) => {
          setHeaders[k] = v;
        }),
        send: jest.fn(),
      } as unknown as Response;

      await controller.serveMedia("event_banner", "test.png", mockReq, mockRes);
      expect(setHeaders["Cache-Control"]).toBe(
        "public, max-age=86400, stale-while-revalidate=3600",
      );
      expect(setHeaders["Content-Type"]).toBe("image/png");
      expect(setHeaders["ETag"]).toBeDefined();
      expect(setHeaders["X-Cache-Status"]).toBe("HIT-LOCAL-ORIGIN");
      expect(mockRes.send).toHaveBeenCalledWith(fileBuffer);
    });
  });
});

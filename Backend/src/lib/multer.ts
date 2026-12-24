import multer,{FileFilterCallback} from "multer";
import { Request } from "express";
import { AppError } from "../utils/AppError.js";

const allowedMimeTypes = ["application/pdf"];

const fileFilter = (
  req:Request,
  file:Express.Multer.File,
  cb:FileFilterCallback
)=>{
    if(allowedMimeTypes.includes(file.mimetype)){
        cb(null,true);
    } else {
        cb(new AppError("Only PDF files are allowed", 415, "NOT_A_PDF"));
    }
};

const limits ={fileSize:5*1024*1024};

const uploader = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits
});

export default uploader.single("Resume");
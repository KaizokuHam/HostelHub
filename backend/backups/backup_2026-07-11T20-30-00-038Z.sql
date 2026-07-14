-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: hostel
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('2e4d0427-7335-4239-9ff4-64ba80ac9461','b88dfadff73a949f89b8eea565bdb64a309af11048eefb037b1b2a22f295b63e','2026-07-11 10:15:51.615','20260711101551_add_remarks',NULL,NULL,'2026-07-11 10:15:51.537',1),('3b5787ca-7b36-418c-a4ed-182f0f997e34','2ca7218c2b1003a496efe0f1e0ea943195ea0bfe865c6411f72df7281007b462','2026-07-09 08:07:54.390','20260709080752_init',NULL,NULL,'2026-07-09 08:07:52.498',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fullName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `lastLogin` datetime(3) DEFAULT NULL,
  `role` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Manager',
  `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `failedAttempts` int NOT NULL DEFAULT '0',
  `lockedUntil` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Admin_username_key` (`username`),
  UNIQUE KEY `Admin_email_key` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin`
--

LOCK TABLES `admin` WRITE;
/*!40000 ALTER TABLE `admin` DISABLE KEYS */;
INSERT INTO `admin` VALUES (1,'admin','$2a$10$zrrVlJ7wRuPfDU95dV/D5.v..NfDFuQBG7KvrvC7jG.i6k6pMpzAS','2026-07-11 16:21:32.119','admin@development.local','Development Admin',1,'2026-07-11 17:19:17.147','Owner','2026-07-11 17:19:17.149',0,NULL);
/*!40000 ALTER TABLE `admin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auditlog`
--

DROP TABLE IF EXISTS `auditlog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auditlog` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `adminName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `details` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `affectedRecord` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `oldValue` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `newValue` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `timestamp` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auditlog`
--

LOCK TABLES `auditlog` WRITE;
/*!40000 ALTER TABLE `auditlog` DISABLE KEYS */;
INSERT INTO `auditlog` VALUES (1,'CREATE_PAYMENT','admin','Received payment of 500 for SURENDRA (GUEST)','MonthlyFees:5','null','{\"id\":1,\"monthlyFeeId\":5,\"amount\":500,\"paymentMode\":\"Cash\",\"receiptNumber\":\"REC-2026-000001\",\"paymentDate\":\"2026-07-11T16:53:06.768Z\",\"remarks\":null,\"createdBy\":\"admin\",\"createdAt\":\"2026-07-11T16:53:06.769Z\"}','2026-07-11 16:53:06.789');
/*!40000 ALTER TABLE `auditlog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bed`
--

DROP TABLE IF EXISTS `bed`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bed` (
  `id` int NOT NULL AUTO_INCREMENT,
  `roomId` int NOT NULL,
  `bedLabel` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `bedId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `monthlyCharge` double NOT NULL,
  `occupied` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Bed_bedId_key` (`bedId`),
  KEY `Bed_roomId_fkey` (`roomId`),
  CONSTRAINT `Bed_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `room` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bed`
--

LOCK TABLES `bed` WRITE;
/*!40000 ALTER TABLE `bed` DISABLE KEYS */;
INSERT INTO `bed` VALUES (1,1,'A','101-A',3400,1),(2,1,'B','101-B',3400,1),(3,2,'A','102-A',3600,0),(4,2,'B','102-B',3600,1),(5,3,'A','201-A',3400,0),(6,3,'B','201-B',3400,1),(7,4,'A','501-A',3000,0),(8,4,'B','501-B',3000,0),(9,4,'C','501-C',3000,0),(10,4,'D','501-D',3000,0),(11,4,'E','501-E',3000,0),(16,6,'A','402-A',3000,0),(17,6,'B','402-B',3000,0),(18,6,'C','402-C',3000,0),(19,6,'D','402-D',3000,0),(23,8,'A','1-A',4500,0),(24,8,'B','1-B',4500,0),(25,8,'C','1-C',4500,0),(26,8,'D','1-D',4500,0),(29,9,'A','401-A',3000,0),(30,9,'B','401-B',3000,0);
/*!40000 ALTER TABLE `bed` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `document`
--

DROP TABLE IF EXISTS `document`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `document` (
  `id` int NOT NULL AUTO_INCREMENT,
  `studentId` int NOT NULL,
  `originalName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fileName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fileType` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fileSize` int NOT NULL,
  `filePath` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploadDate` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Document_studentId_fkey` (`studentId`),
  CONSTRAINT `Document_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `document`
--

LOCK TABLES `document` WRITE;
/*!40000 ALTER TABLE `document` DISABLE KEYS */;
/*!40000 ALTER TABLE `document` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `license`
--

DROP TABLE IF EXISTS `license`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `license` (
  `id` int NOT NULL DEFAULT '1',
  `licenseKey` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customerName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hostelName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activatedOn` datetime(3) DEFAULT NULL,
  `expiry` datetime(3) DEFAULT NULL,
  `status` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UNLICENSED',
  `version` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1.0.0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `license`
--

LOCK TABLES `license` WRITE;
/*!40000 ALTER TABLE `license` DISABLE KEYS */;
INSERT INTO `license` VALUES (1,NULL,NULL,NULL,NULL,NULL,'UNLICENSED','1.0.0','2026-07-11 17:24:34.198','2026-07-11 17:24:34.198');
/*!40000 ALTER TABLE `license` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `monthlock`
--

DROP TABLE IF EXISTS `monthlock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `monthlock` (
  `id` int NOT NULL AUTO_INCREMENT,
  `month` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `year` int NOT NULL,
  `locked` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `lockedAt` datetime(3) DEFAULT NULL,
  `lockedBy` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remarks` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `MonthLock_month_year_key` (`month`,`year`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `monthlock`
--

LOCK TABLES `monthlock` WRITE;
/*!40000 ALTER TABLE `monthlock` DISABLE KEYS */;
INSERT INTO `monthlock` VALUES (1,'July',2026,0,'2026-07-11 17:13:01.414','2026-07-11 17:18:27.100',NULL,NULL,NULL);
/*!40000 ALTER TABLE `monthlock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `monthlyfees`
--

DROP TABLE IF EXISTS `monthlyfees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `monthlyfees` (
  `id` int NOT NULL AUTO_INCREMENT,
  `studentId` int DEFAULT NULL,
  `month` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `year` int NOT NULL,
  `fees` double NOT NULL DEFAULT '0',
  `electricityBill` double NOT NULL DEFAULT '0',
  `extraBills` double NOT NULL DEFAULT '0',
  `totalAmount` double NOT NULL DEFAULT '0',
  `paymentReceived` double NOT NULL DEFAULT '0',
  `dueAmount` double NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `bedId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `roomNumber` int DEFAULT NULL,
  `studentName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `bedLabel` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `joiningDate` datetime(3) DEFAULT NULL,
  `leavingDate` datetime(3) DEFAULT NULL,
  `roomName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `roomRentSnapshot` double NOT NULL DEFAULT '0',
  `studentSerialNumber` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `MonthlyFees_studentId_month_year_key` (`studentId`,`month`,`year`),
  KEY `MonthlyFees_month_year_idx` (`month`,`year`),
  CONSTRAINT `MonthlyFees_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `monthlyfees`
--

LOCK TABLES `monthlyfees` WRITE;
/*!40000 ALTER TABLE `monthlyfees` DISABLE KEYS */;
INSERT INTO `monthlyfees` VALUES (1,1,'July',2026,3600,0,0,3600,0,3600,'2026-07-11 16:47:20.459','2026-07-11 16:47:20.459','102-B',102,'MOHAN LAL','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3600,1),(2,2,'July',2026,4500,0,0,4500,0,4500,'2026-07-11 16:47:20.470','2026-07-11 16:47:20.470','1-A',1,'HIRA LAL','A','2026-07-11 00:00:00.000',NULL,'AC 1',4500,2),(3,3,'July',2026,3400,0,0,3400,0,3400,'2026-07-11 16:47:20.476','2026-07-11 16:47:20.476','101-B',101,'GULMOHAR','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,3),(4,4,'July',2026,3400,0,0,3400,0,3400,'2026-07-11 16:47:20.482','2026-07-11 16:47:20.482','101-A',101,'KASHMIRI LAL','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,4),(5,5,'July',2026,500,0,0,500,500,0,'2026-07-11 16:47:20.487','2026-07-11 16:53:06.772','1-B',1,'SURENDRA (GUEST)','B','2026-07-11 00:00:00.000',NULL,'AC 1',4500,5),(6,1,'August',2026,3600,0,0,3600,0,3600,'2026-07-11 17:13:20.876','2026-07-11 17:13:20.876','102-B',102,'MOHAN LAL','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3600,1),(8,3,'August',2026,3400,0,0,3400,0,3400,'2026-07-11 17:13:20.884','2026-07-11 17:13:20.884','101-B',101,'GULMOHAR','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,3),(9,4,'August',2026,3400,0,0,3400,0,3400,'2026-07-11 17:13:20.887','2026-07-11 17:13:20.887','201-B',201,'KASHMIRI LAL','B','2026-07-11 00:00:00.000',NULL,'2ND FLOOR',3400,4),(10,6,'August',2026,3400,0,0,3400,0,3400,'2026-07-11 17:13:20.891','2026-07-11 17:13:20.891','101-A',101,'GULU','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,6),(11,1,'October',2026,3600,0,0,3600,0,3600,'2026-07-11 17:17:13.953','2026-07-11 17:17:13.953','102-B',102,'MOHAN LAL','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3600,1),(13,3,'October',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:13.969','2026-07-11 17:17:13.969','101-B',101,'GULMOHAR','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,3),(14,4,'October',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:13.975','2026-07-11 17:17:13.975','201-B',201,'KASHMIRI LAL','B','2026-07-11 00:00:00.000',NULL,'2ND FLOOR',3400,4),(15,6,'October',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:13.982','2026-07-11 17:17:13.982','101-A',101,'GULU','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,6),(16,1,'September',2026,3600,0,0,3600,0,3600,'2026-07-11 17:17:37.814','2026-07-11 17:17:37.814','102-B',102,'MOHAN LAL','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3600,1),(17,3,'September',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:37.823','2026-07-11 17:17:37.823','101-B',101,'GULMOHAR','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,3),(18,4,'September',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:37.830','2026-07-11 17:17:37.830','201-B',201,'KASHMIRI LAL','B','2026-07-11 00:00:00.000',NULL,'2ND FLOOR',3400,4),(19,6,'September',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:37.837','2026-07-11 17:17:37.837','101-A',101,'GULU','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,6),(20,1,'November',2026,3600,0,0,3600,0,3600,'2026-07-11 17:17:43.206','2026-07-11 17:17:43.206','102-B',102,'MOHAN LAL','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3600,1),(21,3,'November',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:43.215','2026-07-11 17:17:43.215','101-B',101,'GULMOHAR','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,3),(22,4,'November',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:43.223','2026-07-11 17:17:43.223','201-B',201,'KASHMIRI LAL','B','2026-07-11 00:00:00.000',NULL,'2ND FLOOR',3400,4),(23,6,'November',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:43.231','2026-07-11 17:17:43.231','101-A',101,'GULU','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,6),(24,1,'December',2026,3600,0,0,3600,0,3600,'2026-07-11 17:17:46.274','2026-07-11 17:17:46.274','102-B',102,'MOHAN LAL','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3600,1),(25,3,'December',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:46.283','2026-07-11 17:17:46.283','101-B',101,'GULMOHAR','B','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,3),(26,4,'December',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:46.291','2026-07-11 17:17:46.291','201-B',201,'KASHMIRI LAL','B','2026-07-11 00:00:00.000',NULL,'2ND FLOOR',3400,4),(27,6,'December',2026,3400,0,0,3400,0,3400,'2026-07-11 17:17:46.298','2026-07-11 17:17:46.298','101-A',101,'GULU','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,6),(28,6,'July',2026,3400,0,0,3400,0,3400,'2026-07-11 17:18:28.384','2026-07-11 17:18:28.384','101-A',101,'GULU','A','2026-07-11 00:00:00.000',NULL,'1ST FLOOR',3400,6);
/*!40000 ALTER TABLE `monthlyfees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification`
--

DROP TABLE IF EXISTS `notification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INFO',
  `message` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `isRead` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification`
--

LOCK TABLES `notification` WRITE;
/*!40000 ALTER TABLE `notification` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paymenttransaction`
--

DROP TABLE IF EXISTS `paymenttransaction`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paymenttransaction` (
  `id` int NOT NULL AUTO_INCREMENT,
  `monthlyFeeId` int NOT NULL,
  `amount` double NOT NULL,
  `paymentMode` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `receiptNumber` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `paymentDate` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `remarks` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdBy` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `PaymentTransaction_receiptNumber_key` (`receiptNumber`),
  KEY `PaymentTransaction_monthlyFeeId_fkey` (`monthlyFeeId`),
  CONSTRAINT `PaymentTransaction_monthlyFeeId_fkey` FOREIGN KEY (`monthlyFeeId`) REFERENCES `monthlyfees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paymenttransaction`
--

LOCK TABLES `paymenttransaction` WRITE;
/*!40000 ALTER TABLE `paymenttransaction` DISABLE KEYS */;
INSERT INTO `paymenttransaction` VALUES (1,5,500,'Cash','REC-2026-000001','2026-07-11 16:53:06.768',NULL,'admin','2026-07-11 16:53:06.769');
/*!40000 ALTER TABLE `paymenttransaction` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room`
--

DROP TABLE IF EXISTS `room`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room` (
  `id` int NOT NULL AUTO_INCREMENT,
  `roomNumber` int NOT NULL,
  `roomName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `totalBeds` int NOT NULL DEFAULT '0',
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Room_roomNumber_key` (`roomNumber`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room`
--

LOCK TABLES `room` WRITE;
/*!40000 ALTER TABLE `room` DISABLE KEYS */;
INSERT INTO `room` VALUES (1,101,'1ST FLOOR',2,'1st FLOOR','2026-07-11 16:24:16.820','2026-07-11 16:24:56.250'),(2,102,'1ST FLOOR',2,NULL,'2026-07-11 16:25:29.649','2026-07-11 16:25:29.649'),(3,201,'2ND FLOOR',2,NULL,'2026-07-11 16:25:56.974','2026-07-11 16:25:56.974'),(4,501,'PRK',5,NULL,'2026-07-11 16:26:56.073','2026-07-11 16:26:56.073'),(6,402,'SAI RESIDENCY (BIG ROOM)',4,NULL,'2026-07-11 16:29:56.464','2026-07-11 16:33:51.213'),(8,1,'AC 1',4,NULL,'2026-07-11 16:36:03.985','2026-07-11 16:36:41.897'),(9,401,'SAI RESIDENCY',2,NULL,'2026-07-11 16:59:38.457','2026-07-11 16:59:38.457');
/*!40000 ALTER TABLE `room` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `settings`
--

DROP TABLE IF EXISTS `settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `settings` (
  `id` int NOT NULL DEFAULT '1',
  `hostelName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'My Hostel',
  `ownerName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Admin',
  `address` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `phone` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `logoUrl` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `receiptPrefix` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'REC',
  `currency` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `financialYear` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '2026-2027',
  `theme` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'light',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `accentColor` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sidebarColor` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `backupPath` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `uploadPath` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings`
--

LOCK TABLES `settings` WRITE;
/*!40000 ALTER TABLE `settings` DISABLE KEYS */;
INSERT INTO `settings` VALUES (1,'Development Hostel','Admin','','','',NULL,'REC','INR','2026-2027','light','2026-07-11 16:21:32.148','2026-07-11 16:21:32.148',NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student`
--

DROP TABLE IF EXISTS `student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `fatherName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `mobile` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `emergencyContact` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `college` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `course` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `year` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `joiningDate` datetime(3) DEFAULT NULL,
  `leavingDate` datetime(3) DEFAULT NULL,
  `monthlyFee` double DEFAULT NULL,
  `securityDeposit` double DEFAULT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `photoPath` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `roomId` int DEFAULT NULL,
  `bedId` int DEFAULT NULL,
  `previousRoomNumber` int DEFAULT NULL,
  `previousBedId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `admissionNumber` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remarks` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Student_bedId_key` (`bedId`),
  UNIQUE KEY `Student_admissionNumber_key` (`admissionNumber`),
  KEY `Student_roomId_fkey` (`roomId`),
  KEY `Student_name_idx` (`name`),
  KEY `Student_admissionNumber_idx` (`admissionNumber`),
  CONSTRAINT `Student_bedId_fkey` FOREIGN KEY (`bedId`) REFERENCES `bed` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Student_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `room` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student`
--

LOCK TABLES `student` WRITE;
/*!40000 ALTER TABLE `student` DISABLE KEYS */;
INSERT INTO `student` VALUES (1,'MOHAN LAL','SOHAN LAL','7509096676',NULL,'MEDICAPS','STUDENT',NULL,NULL,'2026-07-11 00:00:00.000',NULL,3600,4000,NULL,NULL,2,4,NULL,NULL,1,'2026-07-11 16:38:52.127','2026-07-11 16:38:52.127','HM-2026-0001',''),(2,'HIRA LAL','SOHAN LAL','7509096675',NULL,'MEDICAP','JOB',NULL,NULL,'2026-07-11 00:00:00.000','2026-07-11 17:17:24.426',4500,4900,NULL,NULL,NULL,NULL,1,'1-A',0,'2026-07-11 16:41:14.548','2026-07-11 17:17:24.430','HM-2026-0002',''),(3,'GULMOHAR','SURENDRA','9826762619',NULL,NULL,'JOB',NULL,NULL,'2026-07-11 00:00:00.000',NULL,3400,4000,NULL,NULL,1,2,NULL,NULL,1,'2026-07-11 16:42:42.934','2026-07-11 16:42:42.934','HM-2026-0003',''),(4,'KASHMIRI LAL','SONU','9926676730',NULL,NULL,'STUDENT',NULL,NULL,'2026-07-11 00:00:00.000',NULL,3400,4000,NULL,NULL,3,6,NULL,NULL,1,'2026-07-11 16:45:05.589','2026-07-11 16:57:42.639','HM-2026-0004',''),(5,'SURENDRA (GUEST)','MIRA DEVE','1234567891',NULL,NULL,'GUEST 2 DAYS RS 500 PER DAY',NULL,NULL,'2026-07-11 00:00:00.000','2026-07-11 16:55:43.833',800,300,NULL,NULL,NULL,NULL,NULL,NULL,0,'2026-07-11 16:46:35.758','2026-07-11 16:55:43.834','HM-2026-0005',''),(6,'GULU',NULL,'9999999999',NULL,NULL,'STUDENT',NULL,NULL,'2026-07-11 00:00:00.000',NULL,3400,3900,NULL,NULL,1,1,NULL,NULL,1,'2026-07-11 17:00:52.775','2026-07-11 17:00:52.775','HM-2026-0006','');
/*!40000 ALTER TABLE `student` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `systeminfo`
--

DROP TABLE IF EXISTS `systeminfo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `systeminfo` (
  `id` int NOT NULL AUTO_INCREMENT,
  `appVersion` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1.0.0',
  `schemaVersion` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1.0.0',
  `databaseVersion` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '1.0.0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `systeminfo`
--

LOCK TABLES `systeminfo` WRITE;
/*!40000 ALTER TABLE `systeminfo` DISABLE KEYS */;
/*!40000 ALTER TABLE `systeminfo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `timelineevent`
--

DROP TABLE IF EXISTS `timelineevent`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `timelineevent` (
  `id` int NOT NULL AUTO_INCREMENT,
  `studentId` int DEFAULT NULL,
  `roomId` int DEFAULT NULL,
  `eventType` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `timestamp` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `TimelineEvent_studentId_fkey` (`studentId`),
  KEY `TimelineEvent_roomId_fkey` (`roomId`),
  CONSTRAINT `TimelineEvent_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `room` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `TimelineEvent_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `timelineevent`
--

LOCK TABLES `timelineevent` WRITE;
/*!40000 ALTER TABLE `timelineevent` DISABLE KEYS */;
INSERT INTO `timelineevent` VALUES (1,NULL,1,'ROOM_CREATED','Room 101 created with 1 beds.','2026-07-11 16:24:16.840'),(2,NULL,1,'ROOM_UPDATED','Room 101 updated.','2026-07-11 16:24:56.273'),(3,NULL,2,'ROOM_CREATED','Room 102 created with 2 beds.','2026-07-11 16:25:29.655'),(4,NULL,3,'ROOM_CREATED','Room 201 created with 2 beds.','2026-07-11 16:25:56.979'),(5,NULL,4,'ROOM_CREATED','Room 501 created with 5 beds.','2026-07-11 16:26:56.081'),(7,NULL,6,'ROOM_CREATED','Room 402 created with 4 beds.','2026-07-11 16:29:56.470'),(12,NULL,6,'ROOM_UPDATED','Room 402 updated.','2026-07-11 16:32:42.109'),(16,NULL,6,'ROOM_UPDATED','Room 402 updated.','2026-07-11 16:33:51.222'),(17,NULL,8,'ROOM_CREATED','Room 1 created with 4 beds.','2026-07-11 16:36:03.990'),(18,NULL,8,'ROOM_UPDATED','Room 1 updated.','2026-07-11 16:36:19.976'),(19,NULL,8,'ROOM_UPDATED','Room 1 updated.','2026-07-11 16:36:34.727'),(20,NULL,8,'ROOM_UPDATED','Room 1 updated.','2026-07-11 16:36:41.901'),(21,1,2,'ADMISSION','Student admitted to the hostel in Room 2.','2026-07-11 16:38:52.135'),(22,2,8,'ADMISSION','Student admitted to the hostel in Room 8.','2026-07-11 16:41:14.552'),(23,3,1,'ADMISSION','Student admitted to the hostel in Room 1.','2026-07-11 16:42:42.941'),(24,4,1,'ADMISSION','Student admitted to the hostel in Room 1.','2026-07-11 16:45:05.598'),(25,5,8,'ADMISSION','Student admitted to the hostel in Room 8.','2026-07-11 16:46:35.767'),(26,5,NULL,'ROOM_CHANGED','Room allocation removed.','2026-07-11 16:54:04.779'),(27,5,NULL,'ARCHIVED','Student archived. Moved out of unassigned room.','2026-07-11 16:55:43.843'),(28,4,3,'ROOM_CHANGED','Moved to Room 3 (Bed 6)','2026-07-11 16:57:42.644'),(30,NULL,9,'ROOM_CREATED','Room 401 created with 2 beds.','2026-07-11 16:59:38.462'),(31,6,1,'ADMISSION','Student admitted to the hostel in Room 1.','2026-07-11 17:00:52.784'),(32,2,NULL,'ARCHIVED','Student archived. Moved out of unassigned room.','2026-07-11 17:17:24.472');
/*!40000 ALTER TABLE `timelineevent` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-12  2:00:00
